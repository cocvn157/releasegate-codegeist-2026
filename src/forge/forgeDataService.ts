import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { buildBlastRadiusGraph } from '../shared/blastGraph';
import { cloneTrains, findTrainByKeyOrId } from '../shared/fixtures';
import { evaluateReleaseTrain } from '../shared/releaseEngine';
import {
  appendRollbackReceipt,
  buildSeedReceipts,
  exportReleaseBriefAdf,
  verifyReceiptChain
} from '../shared/rollbackLedger';
import type {
  BlastRadiusAnalysis,
  LedgerVerificationResult,
  McpControlCommand,
  ReleaseEvaluation,
  ReleaseTrainRecord,
  RollbackReceiptEntry,
  WorkspaceState
} from '../shared/types';

const KVS_TRAINS_KEY = 'releasegate:trains:v1';
const receiptStorageKey = (trainId: string): string => `releasegate:receipts:${trainId}:v1`;

export async function loadTrainsAndReceipts(): Promise<{
  trains: ReleaseTrainRecord[];
  receipts: Record<string, RollbackReceiptEntry[]>;
}> {
  let trains: ReleaseTrainRecord[] = cloneTrains();
  try {
    const stored = await kvs.get<ReleaseTrainRecord[]>(KVS_TRAINS_KEY);
    if (Array.isArray(stored) && stored.length > 0) {
      trains = stored;
    } else {
      await kvs.set(KVS_TRAINS_KEY, trains);
    }
  } catch {
    // Graceful fallback outside Forge KVS runtime
  }

  const defaults = buildSeedReceipts(trains);
  const receipts: Record<string, RollbackReceiptEntry[]> = {};

  for (const train of trains) {
    try {
      const storedLedger = await kvs.get<RollbackReceiptEntry[]>(receiptStorageKey(train.trainId));
      if (Array.isArray(storedLedger) && storedLedger.length > 0) {
        receipts[train.trainId] = storedLedger;
      } else {
        receipts[train.trainId] = defaults[train.trainId] ?? [];
        await kvs.set(receiptStorageKey(train.trainId), receipts[train.trainId]);
      }
    } catch {
      receipts[train.trainId] = defaults[train.trainId] ?? [];
    }
  }

  return { trains, receipts };
}

export async function enrichTrainFromJiraContext(
  train: ReleaseTrainRecord,
  issueKey?: string | null
): Promise<ReleaseTrainRecord> {
  if (!issueKey) return train;
  try {
    const response = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}`, {
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) {
      return train;
    }
    const issueJson = (await response.json()) as {
      key?: string;
      fields?: { summary?: string; project?: { key?: string } };
    };
    const summary = issueJson.fields?.summary;
    const projectKey = issueJson.fields?.project?.key;
    return {
      ...train,
      jiraIssueKey: issueJson.key ?? train.jiraIssueKey,
      projectKey: projectKey ?? train.projectKey,
      title: summary ? `${summary} — ${train.title}` : train.title
    };
  } catch {
    return train;
  }
}

export async function buildForgeWorkspaceState(options: {
  trainOrIssueKey?: string;
  issueKey?: string | null;
  projectKey?: string | null;
}): Promise<WorkspaceState> {
  const { trains, receipts } = await loadTrainsAndReceipts();
  const targetKey = options.trainOrIssueKey ?? options.issueKey ?? 'TRAIN-2026.12.03-A';
  const baseActive = findTrainByKeyOrId(trains, targetKey);
  const enrichedActive = await enrichTrainFromJiraContext(baseActive, options.issueKey);

  const resolvedTrains = trains.map((t) =>
    t.trainId === enrichedActive.trainId ? enrichedActive : t
  );

  const evaluations: Record<string, ReleaseEvaluation> = {};
  const blastGraphs: Record<string, BlastRadiusAnalysis> = {};
  const ledgerVerifications: Record<string, LedgerVerificationResult> = {};

  for (const train of resolvedTrains) {
    const ledger = receipts[train.trainId] ?? [];
    const verification = verifyReceiptChain(ledger);
    const ev = evaluateReleaseTrain(train, ledger, verification);
    evaluations[train.trainId] = ev;
    blastGraphs[train.trainId] = buildBlastRadiusGraph(train, ev, 2);
    ledgerVerifications[train.trainId] = verification;
  }

  return {
    mode: 'forge-live',
    activeTrainId: enrichedActive.trainId,
    activeIssueKey: options.issueKey ?? null,
    activeProjectKey: options.projectKey ?? null,
    trains: resolvedTrains,
    evaluations,
    blastGraphs,
    receipts,
    ledgerVerifications
  };
}

export async function persistReleaseControlReceipt(params: {
  trainOrIssueKey: string;
  controlAction: McpControlCommand;
  actorId: string;
  actorName: string;
  actorRole?: string;
  rationale: string;
  postJiraComment?: boolean;
}): Promise<{
  ok: boolean;
  error?: string;
  train: ReleaseTrainRecord;
  ledger: RollbackReceiptEntry[];
  verification: LedgerVerificationResult;
}> {
  const { trains, receipts } = await loadTrainsAndReceipts();
  const train = findTrainByKeyOrId(trains, params.trainOrIssueKey);
  const existingLedger = receipts[train.trainId] ?? [];
  const existingVerification = verifyReceiptChain(existingLedger);
  const evaluation = evaluateReleaseTrain(train, existingLedger, existingVerification);

  const result = appendRollbackReceipt(train, evaluation, existingLedger, {
    controlAction: params.controlAction,
    actorId: params.actorId,
    actorName: params.actorName,
    actorRole: params.actorRole,
    rationale: params.rationale
  });

  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
      train,
      ledger: existingLedger,
      verification: result.verification
    };
  }

  try {
    await kvs.set(receiptStorageKey(train.trainId), result.ledger);
  } catch {
    // Non-fatal in standalone test contexts
  }

  if (params.postJiraComment) {
    try {
      const updatedEval = evaluateReleaseTrain(train, result.ledger, result.verification);
      const updatedBlast = buildBlastRadiusGraph(train, updatedEval, 2);
      const adfBody = exportReleaseBriefAdf(train, updatedEval, updatedBlast, result.ledger);
      await api.asApp().requestJira(route`/rest/api/3/issue/${train.jiraIssueKey}/comment`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ body: adfBody })
      });
    } catch {
      // Best-effort Jira comment posting when running without live Jira issue
    }
  }

  return {
    ok: true,
    train,
    ledger: result.ledger,
    verification: result.verification
  };
}
