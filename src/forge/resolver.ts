import Resolver from '@forge/resolver';
import { buildBlastRadiusGraph } from '../shared/blastGraph';
import { findTrainByKeyOrId } from '../shared/fixtures';
import { dispatchMcpTool } from '../shared/mcpBridge';
import { evaluateReleaseTrain, simulateReleaseWhatIf } from '../shared/releaseEngine';
import {
  exportReleaseBriefAdf,
  exportReleaseBriefMarkdown,
  verifyReceiptChain
} from '../shared/rollbackLedger';
import type { McpControlCommand, McpToolName, WhatIfReleaseInput } from '../shared/types';
import {
  buildForgeWorkspaceState,
  loadTrainsAndReceipts,
  persistReleaseControlReceipt
} from './forgeDataService';

const resolver = new Resolver();

resolver.define('getWorkspaceState', async (req) => {
  const payload = (req.payload ?? {}) as { trainOrIssueKey?: string };
  const ctx = (req.context ?? {}) as {
    extension?: {
      issue?: { key?: string };
      project?: { key?: string };
    };
  };
  const issueKey = ctx.extension?.issue?.key ?? null;
  const projectKey = ctx.extension?.project?.key ?? null;

  return buildForgeWorkspaceState({
    trainOrIssueKey: payload.trainOrIssueKey,
    issueKey,
    projectKey
  });
});

resolver.define('simulateReleaseWhatIf', async (req) => {
  const payload = (req.payload ?? {}) as {
    trainOrIssueKey?: string;
    simulation?: WhatIfReleaseInput;
  };
  const { trains, receipts } = await loadTrainsAndReceipts();
  const train = findTrainByKeyOrId(trains, payload.trainOrIssueKey);
  const ledger = receipts[train.trainId] ?? [];
  const verification = verifyReceiptChain(ledger);
  return simulateReleaseWhatIf(train, payload.simulation ?? {}, ledger, verification);
});

resolver.define('runMcpTool', async (req) => {
  const payload = (req.payload ?? {}) as {
    tool?: McpToolName;
    args?: Record<string, unknown>;
  };
  const { trains, receipts } = await loadTrainsAndReceipts();
  const tool = payload.tool ?? 'evaluate-release-train';
  if (tool === 'dispatch-release-control') {
    const args = payload.args ?? {};
    const persisted = await persistReleaseControlReceipt({
      trainOrIssueKey: String(args.trainOrIssueKey ?? 'TRAIN-2026.12.03-A'),
      controlAction: String(args.controlAction ?? 'hold_migration') as McpControlCommand,
      actorId: String(args.actorId ?? ''),
      actorName: String(args.actorName ?? ''),
      actorRole: typeof args.actorRole === 'string' ? args.actorRole : undefined,
      rationale: String(args.rationale ?? ''),
      postJiraComment: Boolean(args.postJiraComment)
    });
    if (!persisted.ok) {
      return dispatchMcpTool('dispatch-release-control', args, { trains, receipts });
    }
    receipts[persisted.train.trainId] = persisted.ledger;
    const latest = persisted.ledger[persisted.ledger.length - 1];
    const updatedEval = evaluateReleaseTrain(persisted.train, persisted.ledger, persisted.verification);
    return {
      ok: true,
      tool,
      summary: `Executed ${latest.controlAction} on ${persisted.train.trainId} (${persisted.train.jiraIssueKey}); sealed SHA-256 receipt #${latest.seq}.`,
      reasoningTrace: [
        `1. Loaded train ${persisted.train.trainId} (${persisted.train.jiraIssueKey}).`,
        `2. Enforced separation of duties against author ${persisted.train.author.graphNodeId}.`,
        `3. Recorded receipt #${latest.seq} into @forge/kvs (${persisted.verification.entryCount} entries).`,
        `4. Verified FIPS 180-4 SHA-256 chain integrity: ${persisted.verification.latestHash.slice(0, 16)}...`,
        `5. Updated train readiness score: ${updatedEval.readinessScore}/100 (${updatedEval.verdict}).`
      ],
      citations: {
        jiraKeys: [persisted.train.jiraIssueKey],
        confluenceIds: [persisted.train.confluenceAdrPageId, persisted.train.confluenceRunbookPageId],
        teamworkGraphNodes: [
          persisted.train.serviceGraphNodeId,
          persisted.train.releaseCaptain.graphNodeId
        ]
      },
      data: {
        receipt: latest,
        ledger: persisted.ledger,
        verification: persisted.verification,
        evaluation: updatedEval
      }
    };
  }
  return dispatchMcpTool(tool, payload.args ?? {}, { trains, receipts });
});

resolver.define('dispatchReleaseControl', async (req) => {
  const payload = (req.payload ?? {}) as {
    trainOrIssueKey: string;
    controlAction: McpControlCommand;
    actorId: string;
    actorName: string;
    actorRole?: string;
    rationale: string;
    postJiraComment?: boolean;
  };
  const persisted = await persistReleaseControlReceipt(payload);
  return {
    ok: persisted.ok,
    error: persisted.error,
    ledger: persisted.ledger,
    verification: persisted.verification
  };
});

resolver.define('exportReleaseBrief', async (req) => {
  const payload = (req.payload ?? {}) as { trainOrIssueKey?: string };
  const { trains, receipts } = await loadTrainsAndReceipts();
  const train = findTrainByKeyOrId(trains, payload.trainOrIssueKey);
  const ledger = receipts[train.trainId] ?? [];
  const verification = verifyReceiptChain(ledger);
  const evaluation = evaluateReleaseTrain(train, ledger, verification);
  const blast = buildBlastRadiusGraph(train, evaluation, 2);

  return {
    trainId: train.trainId,
    markdown: exportReleaseBriefMarkdown(train, evaluation, blast, ledger),
    adf: exportReleaseBriefAdf(train, evaluation, blast, ledger)
  };
});

export const handler = resolver.getDefinitions();
