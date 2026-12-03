import { buildBlastRadiusGraph } from './blastGraph';
import { findTrainByKeyOrId } from './fixtures';
import { evaluateReleaseTrain, simulateReleaseWhatIf } from './releaseEngine';
import { appendRollbackReceipt, verifyReceiptChain } from './rollbackLedger';
import type {
  McpControlCommand,
  McpToolExecutionResult,
  McpToolName,
  MigrationStrategy,
  ReleaseTrainRecord,
  RollbackReceiptEntry
} from './types';

const VALID_CONTROLS: McpControlCommand[] = [
  'approve_canary',
  'hold_migration',
  'generate_postrelease_check'
];

export function dispatchMcpTool(
  tool: McpToolName,
  args: Record<string, unknown>,
  context: {
    trains: ReleaseTrainRecord[];
    receipts: Record<string, RollbackReceiptEntry[]>;
    nowIso?: string;
  }
): McpToolExecutionResult {
  const { trains, receipts, nowIso } = context;

  if (tool === 'evaluate-release-train') {
    const key = typeof args.trainOrIssueKey === 'string' ? args.trainOrIssueKey : 'TRAIN-2026.12.03-A';
    const train = findTrainByKeyOrId(trains, key);
    const ledger = receipts[train.trainId] ?? [];
    const verification = verifyReceiptChain(ledger);
    const evaluation = evaluateReleaseTrain(train, ledger, verification);
    const blast = buildBlastRadiusGraph(train, evaluation, 2);

    return {
      ok: true,
      tool,
      summary: `${train.trainId} (${train.jiraIssueKey}) scored ${evaluation.readinessScore}/100 — ${evaluation.verdict}. Blast radius ${evaluation.blastRadiusScore}/100, recommended MCP action: ${evaluation.recommendedControl}.`,
      reasoningTrace: [
        `1. Resolved release train ${train.trainId} (${train.jiraIssueKey}) on ${train.serviceGraphNodeId}.`,
        `2. Checked Schema Migration Lock (${train.schemaMigration.strategy}, backward dry-run exit ${train.schemaMigration.backwardDryRunExitCode}).`,
        `3. Scored Progressive Canary ${train.canary.flagKey} at ${train.canary.stagePercent}% (+${evaluation.p99DeltaMs}ms p99, ${train.canary.errorBudgetBurnPctPerHr}%/hr burn, blast ${evaluation.blastRadiusScore}/100).`,
        `4. Evaluated UTC freeze guard (inFreeze=${train.freezePolicy.inFreezeWindow}) and ${evaluation.independentApproverCount}/2 independent quorum sign-offs.`,
        `5. Verified SHA-256 rollback receipt chain (${verification.entryCount} entries, valid=${verification.valid}) and recommended ${evaluation.recommendedControl}.`
      ],
      citations: {
        jiraKeys: [train.jiraIssueKey],
        confluenceIds: [train.confluenceAdrPageId, train.confluenceRunbookPageId],
        teamworkGraphNodes: [
          train.serviceGraphNodeId,
          train.teamGraphNodeId,
          ...train.downstreamDependents.map((d) => d.graphNodeId)
        ]
      },
      data: {
        train,
        evaluation,
        blast,
        verification
      }
    };
  }

  if (tool === 'simulate-release-whatif') {
    const key = typeof args.trainOrIssueKey === 'string' ? args.trainOrIssueKey : 'TRAIN-2026.12.03-A';
    const train = findTrainByKeyOrId(trains, key);
    const ledger = receipts[train.trainId] ?? [];
    const verification = verifyReceiptChain(ledger);
    const migrationStrategy =
      typeof args.migrationStrategy === 'string'
        ? (args.migrationStrategy.trim().toUpperCase() as MigrationStrategy)
        : undefined;

    const sim = simulateReleaseWhatIf(
      train,
      {
        migrationStrategy,
        backwardDryRunPassed:
          typeof args.backwardDryRunPassed === 'boolean' ? args.backwardDryRunPassed : undefined,
        canaryStagePercent:
          typeof args.canaryStagePercent === 'number' ? args.canaryStagePercent : undefined,
        p99LatencyDeltaMs:
          typeof args.p99LatencyDeltaMs === 'number' ? args.p99LatencyDeltaMs : undefined,
        errorBudgetBurnPctPerHr:
          typeof args.errorBudgetBurnPctPerHr === 'number'
            ? args.errorBudgetBurnPctPerHr
            : undefined,
        outsideFreezeWindow: Boolean(args.outsideFreezeWindow),
        addIndependentQuorumSignoff: Boolean(args.addIndependentQuorumSignoff)
      },
      ledger,
      verification
    );

    return {
      ok: true,
      tool,
      summary: `What-If simulation for ${train.trainId}: readiness ${sim.before.readinessScore} -> ${sim.after.readinessScore}/100 (${sim.before.verdict} -> ${sim.after.verdict}), blast ${sim.before.blastRadiusScore} -> ${sim.after.blastRadiusScore}.`,
      reasoningTrace: [
        `1. Snapshotted baseline gates for ${train.trainId} (${sim.before.readinessScore}/100, ${sim.before.verdict}).`,
        `2. Applied ${sim.appliedActions.length} isolated What-If override(s): ${sim.appliedActions.join('; ') || 'none'}.`,
        `3. Re-evaluated all 4 hard gates including Schema Lock, Blast Radius, Freeze/Quorum, and Rollback Receipt.`,
        `4. Computed readiness delta (${sim.scoreDelta >= 0 ? `+${sim.scoreDelta}` : sim.scoreDelta}) and blast delta (${sim.blastDelta >= 0 ? `+${sim.blastDelta}` : sim.blastDelta}).`,
        `5. Recommended next control: ${sim.after.recommendedControl}.`
      ],
      citations: {
        jiraKeys: [train.jiraIssueKey],
        confluenceIds: [train.confluenceAdrPageId, train.confluenceRunbookPageId],
        teamworkGraphNodes: [train.serviceGraphNodeId, train.teamGraphNodeId]
      },
      data: {
        simulation: sim
      }
    };
  }

  if (tool === 'inspect-blast-radius') {
    const key = typeof args.trainOrIssueKey === 'string' ? args.trainOrIssueKey : 'TRAIN-2026.12.03-A';
    const maxDepth = typeof args.maxDepth === 'number' && args.maxDepth === 1 ? 1 : 2;
    const train = findTrainByKeyOrId(trains, key);
    const ledger = receipts[train.trainId] ?? [];
    const verification = verifyReceiptChain(ledger);
    const evaluation = evaluateReleaseTrain(train, ledger, verification);
    const blast = buildBlastRadiusGraph(train, evaluation, maxDepth);

    return {
      ok: true,
      tool,
      summary: `Teamwork Graph blast radius for ${train.serviceId} (${train.trainId}): ${blast.blastRadiusScore}/100 across ${blast.tier0ImpactCount} Tier-0 dependent(s) and ${blast.affectedTeams.length} consumer team(s).`,
      reasoningTrace: [
        `1. Anchored graph traversal at ${train.serviceGraphNodeId} (${train.environment}) at depth ${maxDepth}.`,
        `2. Inspected ${train.downstreamDependents.length} downstream Teamwork Graph dependencies (${blast.tier0ImpactCount} Tier-0).`,
        `3. Correlated ${train.canary.stagePercent}% canary ring (+${evaluation.p99DeltaMs}ms p99, ${train.canary.errorBudgetBurnPctPerHr}%/hr SLO burn).`,
        `4. Aggregated affected consumer teams: ${blast.affectedTeams.join(', ')}.`,
        `5. Built ${blast.nodes.length}-node, ${blast.edges.length}-edge blast topology.`
      ],
      citations: {
        jiraKeys: [train.jiraIssueKey],
        confluenceIds: [train.confluenceRunbookPageId],
        teamworkGraphNodes: [
          train.serviceGraphNodeId,
          ...train.downstreamDependents.map((d) => d.graphNodeId),
          ...train.downstreamDependents.map((d) => d.teamGraphNodeId)
        ]
      },
      data: {
        blast,
        evaluation
      }
    };
  }

  // dispatch-release-control
  const key = typeof args.trainOrIssueKey === 'string' ? args.trainOrIssueKey : 'TRAIN-2026.12.03-A';
  const train = findTrainByKeyOrId(trains, key);
  const rawControl = typeof args.controlAction === 'string' ? args.controlAction.trim() : 'hold_migration';
  const controlAction = VALID_CONTROLS.includes(rawControl as McpControlCommand)
    ? (rawControl as McpControlCommand)
    : 'hold_migration';

  const existingLedger = receipts[train.trainId] ?? [];
  const existingVerification = verifyReceiptChain(existingLedger);
  const evaluation = evaluateReleaseTrain(train, existingLedger, existingVerification);

  const actorId = typeof args.actorId === 'string' ? args.actorId : '';
  const actorName = typeof args.actorName === 'string' ? args.actorName : '';
  const actorRole = typeof args.actorRole === 'string' ? args.actorRole : 'Release Captain';
  const rationale = typeof args.rationale === 'string' ? args.rationale : '';

  const appended = appendRollbackReceipt(train, evaluation, existingLedger, {
    controlAction,
    actorId,
    actorName,
    actorRole,
    rationale,
    recordedAtUtc: nowIso
  });

  if (!appended.ok) {
    return {
      ok: false,
      tool,
      summary: appended.error ?? 'Control dispatch rejected.',
      error: appended.error,
      reasoningTrace: [
        `1. Evaluated ${train.trainId} (${train.jiraIssueKey}) before executing ${controlAction}.`,
        `2. Checked separation of duties against author ${train.author.graphNodeId} and hard blockers.`,
        `3. Rejected control dispatch: ${appended.error}`
      ],
      citations: {
        jiraKeys: [train.jiraIssueKey],
        confluenceIds: [train.confluenceAdrPageId],
        teamworkGraphNodes: [train.serviceGraphNodeId, train.author.graphNodeId]
      },
      data: {
        evaluation,
        verification: appended.verification
      }
    };
  }

  receipts[train.trainId] = appended.ledger;
  const latest = appended.ledger[appended.ledger.length - 1];
  const updatedEvaluation = evaluateReleaseTrain(train, appended.ledger, appended.verification);

  return {
    ok: true,
    tool,
    summary: `Executed ${controlAction} on ${train.trainId} (${train.jiraIssueKey}); sealed SHA-256 receipt #${latest.seq} (${latest.hash.slice(0, 14)}...).`,
    reasoningTrace: [
      `1. Loaded ${train.trainId} (${train.jiraIssueKey}) and verified pre-conditions for ${controlAction}.`,
      `2. Confirmed independent operator ${actorName} (${actorId}) distinct from train author ${train.author.accountId}.`,
      `3. Bound deterministic rollback SHA ${train.previousGoodSha} and kill switch ${train.canary.flagKey}.`,
      `4. Minted FIPS 180-4 SHA-256 receipt #${latest.seq}: ${latest.hash.slice(0, 16)}...`,
      `5. Updated gate evaluation (${updatedEvaluation.readinessScore}/100, ${updatedEvaluation.verdict}).`
    ],
    citations: {
      jiraKeys: [train.jiraIssueKey],
      confluenceIds: [train.confluenceAdrPageId, train.confluenceRunbookPageId],
      teamworkGraphNodes: [train.serviceGraphNodeId, train.releaseCaptain.graphNodeId]
    },
    data: {
      receipt: latest,
      ledger: appended.ledger,
      verification: appended.verification,
      evaluation: updatedEvaluation
    }
  };
}
