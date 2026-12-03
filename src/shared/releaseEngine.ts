import type {
  GateCheckResult,
  GateStatus,
  LedgerVerificationResult,
  McpControlCommand,
  ReleaseEvaluation,
  ReleaseTrainRecord,
  ReleaseVerdict,
  RollbackReceiptEntry,
  WhatIfReleaseInput,
  WhatIfSimulationResult
} from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function evaluateSchemaGate(train: ReleaseTrainRecord): GateCheckResult {
  const { schemaMigration } = train;
  const findings: string[] = [];
  let score = 30;
  let status: GateStatus = 'PASS';

  const isDestructiveStrategy =
    schemaMigration.strategy === 'DROP_COLUMN' || schemaMigration.strategy === 'LOCK_TABLE_ALTER';
  const ddlUpper = schemaMigration.ddlPreview.toUpperCase();
  const containsDestructiveDdl =
    /\bDROP\s+COLUMN\b/.test(ddlUpper) ||
    /\bDROP\s+TABLE\b/.test(ddlUpper) ||
    /\bTRUNCATE\b/.test(ddlUpper) ||
    /\bALTER\s+COLUMN\b.*\bTYPE\b/.test(ddlUpper);

  if (isDestructiveStrategy || containsDestructiveDdl) {
    score -= 22;
    status = 'FAIL';
    findings.push(
      `Destructive DDL strategy ${schemaMigration.strategy} blocks zero-downtime rollout on ${schemaMigration.affectedTables.join(', ')}.`
    );
  }

  if (schemaMigration.forwardDryRunExitCode !== 0) {
    score -= 14;
    status = 'FAIL';
    findings.push(`Forward migration dry-run exited ${schemaMigration.forwardDryRunExitCode}.`);
  }

  if (schemaMigration.backwardDryRunExitCode !== 0) {
    score -= 16;
    status = 'FAIL';
    findings.push(
      `Backward rollback dry-run exited ${schemaMigration.backwardDryRunExitCode}; instant schema revert unsafe.`
    );
  }

  if (
    schemaMigration.strategy === 'ZERO_DOWNTIME_EXPAND_CONTRACT' &&
    schemaMigration.dualReadWindowHours < 24
  ) {
    score -= 6;
    if (status === 'PASS') status = 'WARN';
    findings.push(
      `Dual-read window ${schemaMigration.dualReadWindowHours}h is below 24h expand-contract minimum.`
    );
  }

  if (findings.length === 0) {
    findings.push(
      `${schemaMigration.strategy} verified: forward exit 0, backward exit 0, ${schemaMigration.dualReadWindowHours}h dual-read window.`
    );
  }

  return {
    id: 'SCHEMA_MIGRATION_LOCK',
    title: 'Schema & DB Migration Dry-Run Lock',
    weight: 30,
    score: clamp(score, 0, 30),
    status,
    summary:
      status === 'PASS'
        ? `${schemaMigration.strategy} safe (${schemaMigration.migrationId})`
        : `${schemaMigration.strategy} locked (${findings[0]})`,
    findings,
    remediation:
      status === 'PASS'
        ? 'Migration contract verified for both forward deploy and backward rollback.'
        : 'Convert DDL to ZERO_DOWNTIME_EXPAND_CONTRACT with >=24h dual-read window and exit-0 backward dry-run.'
  };
}

export function computeBlastRadiusScore(train: ReleaseTrainRecord): number {
  const stageWeight = train.canary.stagePercent * 0.32;
  const p99Delta = Math.max(0, train.canary.canaryP99Ms - train.canary.baselineP99Ms);
  const latencyWeight = clamp(p99Delta * 0.55, 0, 32);
  const budgetWeight = clamp(train.canary.errorBudgetBurnPctPerHr * 4.5, 0, 28);

  let graphWeight = 0;
  for (const dep of train.downstreamDependents) {
    const tierFactor = dep.tier === 'TIER_0' ? 9 : dep.tier === 'TIER_1' ? 5 : 2.5;
    const couplingFactor =
      dep.coupling === 'SHARED_DB' ? 1.4 : dep.coupling === 'SYNC_RPC' ? 1.2 : 0.7;
    graphWeight += tierFactor * couplingFactor * (0.4 + dep.rpmSharePct / 100);
  }
  const normalizedGraph = clamp(graphWeight * (0.35 + train.canary.stagePercent / 150), 0, 32);

  return Math.round(clamp(stageWeight + latencyWeight + budgetWeight + normalizedGraph, 0, 100));
}

function evaluateCanaryGate(train: ReleaseTrainRecord): {
  gate: GateCheckResult;
  blastRadiusScore: number;
  p99DeltaMs: number;
} {
  const { canary, downstreamDependents } = train;
  const p99DeltaMs = Math.round((canary.canaryP99Ms - canary.baselineP99Ms) * 10) / 10;
  const blastRadiusScore = computeBlastRadiusScore(train);
  const findings: string[] = [];
  let score = 30;
  let status: GateStatus = 'PASS';

  if (blastRadiusScore >= 65) {
    score -= 18;
    status = 'FAIL';
    findings.push(
      `Teamwork Graph blast-radius score ${blastRadiusScore}/100 exceeds 65 threshold across ${downstreamDependents.length} downstream services.`
    );
  } else if (blastRadiusScore >= 38) {
    score -= 8;
    status = 'WARN';
    findings.push(
      `Moderate canary blast-radius score ${blastRadiusScore}/100 across ${downstreamDependents.length} downstream services.`
    );
  }

  if (p99DeltaMs >= 45) {
    score -= 12;
    status = 'FAIL';
    findings.push(`Canary p99 latency regression +${p99DeltaMs}ms exceeds +45ms ceiling.`);
  } else if (p99DeltaMs >= 20) {
    score -= 5;
    if (status === 'PASS') status = 'WARN';
    findings.push(`Canary p99 latency +${p99DeltaMs}ms requires close telemetry watch.`);
  }

  if (canary.errorBudgetBurnPctPerHr >= 5.0) {
    score -= 12;
    status = 'FAIL';
    findings.push(
      `SLO error-budget burn ${canary.errorBudgetBurnPctPerHr}%/hr exceeds 5.0%/hr emergency stop.`
    );
  } else if (canary.errorBudgetBurnPctPerHr >= 2.5) {
    score -= 5;
    if (status === 'PASS') status = 'WARN';
    findings.push(`Elevated error-budget burn ${canary.errorBudgetBurnPctPerHr}%/hr.`);
  }

  if (findings.length === 0) {
    findings.push(
      `Canary ${canary.flagKey} at ${canary.stagePercent}%: +${p99DeltaMs}ms p99, ${canary.errorBudgetBurnPctPerHr}%/hr burn, blast ${blastRadiusScore}/100.`
    );
  }

  return {
    blastRadiusScore,
    p99DeltaMs,
    gate: {
      id: 'CANARY_BLAST_RADIUS',
      title: 'Progressive Canary Blast-Radius Score',
      weight: 30,
      score: clamp(score, 0, 30),
      status,
      summary: `Blast ${blastRadiusScore}/100 · ${canary.stagePercent}% ring · +${p99DeltaMs}ms p99`,
      findings,
      remediation:
        status === 'PASS'
          ? 'Progressive canary ring is within p99 and Teamwork Graph blast thresholds.'
          : 'Throttle canary ring to <=10%, isolate shared-DB dependents, and resolve p99 tail latency.'
    }
  };
}

function evaluateFreezeQuorumGate(train: ReleaseTrainRecord): {
  gate: GateCheckResult;
  authorSoloApprovalBlocked: boolean;
  independentApproverCount: number;
} {
  const { freezePolicy, author } = train;
  const distinctIndependent = new Map<string, string>();
  let authorApprovedSelf = false;

  for (const approval of freezePolicy.quorumApprovals) {
    if (approval.accountId === author.accountId) {
      authorApprovedSelf = true;
    } else {
      distinctIndependent.set(approval.accountId, approval.displayName);
    }
  }

  const independentApproverCount = distinctIndependent.size;
  const authorSoloApprovalBlocked = authorApprovedSelf && independentApproverCount === 0;
  const findings: string[] = [];
  let score = 20;
  let status: GateStatus = 'PASS';

  if (freezePolicy.inFreezeWindow) {
    score -= 12;
    status = 'FAIL';
    findings.push(
      `Active UTC freeze window (${freezePolicy.activeFreezeWindow ?? 'PROD_FREEZE'}) blocks rollout.`
    );
  }

  if (freezePolicy.peakTrafficLoadPct >= 80) {
    score -= 6;
    if (status === 'PASS') status = 'WARN';
    findings.push(`Cluster peak-traffic load ${freezePolicy.peakTrafficLoadPct}% exceeds 80% budget.`);
  }

  if (independentApproverCount < 2) {
    if (authorSoloApprovalBlocked) {
      score -= 10;
      status = 'FAIL';
      findings.push(
        `Solo author approval by ${author.displayName} blocked; requires 2 independent quorum sign-offs.`
      );
    } else {
      score -= 7;
      if (status === 'PASS') status = 'WARN';
      findings.push(
        `Only ${independentApproverCount}/2 independent on-call/captain quorum approvals recorded.`
      );
    }
  }

  if (findings.length === 0) {
    findings.push(
      `Clear UTC slot (${freezePolicy.peakTrafficLoadPct}% load) with ${independentApproverCount} independent quorum sign-offs.`
    );
  }

  return {
    authorSoloApprovalBlocked,
    independentApproverCount,
    gate: {
      id: 'FREEZE_QUORUM_GUARD',
      title: 'UTC Freeze-Window & On-Call Quorum Guard',
      weight: 20,
      score: clamp(score, 0, 20),
      status,
      summary: `${independentApproverCount}/2 quorum · ${freezePolicy.inFreezeWindow ? 'IN FREEZE' : 'UTC CLEAR'}`,
      findings,
      remediation:
        status === 'PASS'
          ? 'Deployment window and two-person quorum policy satisfied.'
          : 'Schedule outside UTC freeze window and obtain Release Captain + On-Call Service Owner sign-off.'
    }
  };
}

function evaluateRollbackGate(
  train: ReleaseTrainRecord,
  ledger: RollbackReceiptEntry[],
  ledgerVerification?: LedgerVerificationResult
): GateCheckResult {
  const findings: string[] = [];
  let score = 20;
  let status: GateStatus = 'PASS';

  if (!train.canary.instantKillSwitchVerified) {
    score -= 12;
    status = 'FAIL';
    findings.push(
      `Feature-flag kill switch ${train.canary.flagKey} has not passed dry-run revert verification.`
    );
  }

  if (!train.previousGoodSha || train.previousGoodSha === train.commitSha) {
    score -= 10;
    status = 'FAIL';
    findings.push('Deterministic previousGoodSha rollback target is missing or identical to commitSha.');
  }

  if (ledgerVerification && !ledgerVerification.valid) {
    score -= 14;
    status = 'FAIL';
    findings.push(`SHA-256 rollback receipt chain invalid at seq ${ledgerVerification.brokenAtSeq}.`);
  }

  if (ledger.length === 0) {
    score -= 4;
    if (status === 'PASS') status = 'WARN';
    findings.push('No SHA-256 control receipt recorded yet; dispatch MCP control to seal.');
  }

  if (findings.length === 0) {
    findings.push(
      `Rollback target ${train.previousGoodSha}, kill-switch verified, ${ledger.length} SHA-256 receipt(s) intact.`
    );
  }

  return {
    id: 'ROLLBACK_RECEIPT_MCP',
    title: 'Deterministic Rollback Receipt & MCP Lock',
    weight: 20,
    score: clamp(score, 0, 20),
    status,
    summary: `Target ${train.previousGoodSha} · ${ledger.length} receipt(s) · ${train.canary.instantKillSwitchVerified ? 'Kill-switch ready' : 'Kill-switch unverified'}`,
    findings,
    remediation:
      status === 'PASS'
        ? 'Deterministic rollback target and SHA-256 receipt chain verified.'
        : 'Verify feature-flag kill switch and record an immutable SHA-256 receipt via MCP control dispatch.'
  };
}

export function evaluateReleaseTrain(
  train: ReleaseTrainRecord,
  ledger: RollbackReceiptEntry[] = [],
  ledgerVerification?: LedgerVerificationResult
): ReleaseEvaluation {
  const schemaGate = evaluateSchemaGate(train);
  const canaryEval = evaluateCanaryGate(train);
  const freezeEval = evaluateFreezeQuorumGate(train);
  const rollbackGate = evaluateRollbackGate(train, ledger, ledgerVerification);

  const gates: GateCheckResult[] = [
    schemaGate,
    canaryEval.gate,
    freezeEval.gate,
    rollbackGate
  ];

  const readinessScore = clamp(
    gates.reduce((sum, g) => sum + g.score, 0),
    0,
    100
  );

  const failedGates = gates.filter((g) => g.status === 'FAIL');
  const warnGates = gates.filter((g) => g.status === 'WARN');

  let verdict: ReleaseVerdict;
  if (failedGates.length > 0 || readinessScore < 55) {
    verdict = 'BLOCKED_HOLD_MIGRATION';
  } else if (warnGates.length > 0 || readinessScore < 80) {
    verdict = 'CANARY_HOLD_REVIEW';
  } else {
    verdict = 'READY_TO_ADVANCE';
  }

  let recommendedControl: McpControlCommand;
  if (schemaGate.status === 'FAIL' || verdict === 'BLOCKED_HOLD_MIGRATION') {
    recommendedControl = 'hold_migration';
  } else if (verdict === 'READY_TO_ADVANCE') {
    recommendedControl = 'approve_canary';
  } else {
    recommendedControl = 'generate_postrelease_check';
  }

  const hardBlockers = failedGates.flatMap((g) => g.findings);

  return {
    trainId: train.trainId,
    jiraIssueKey: train.jiraIssueKey,
    readinessScore,
    blastRadiusScore: canaryEval.blastRadiusScore,
    p99DeltaMs: canaryEval.p99DeltaMs,
    verdict,
    recommendedControl,
    hardBlockers,
    authorSoloApprovalBlocked: freezeEval.authorSoloApprovalBlocked,
    independentApproverCount: freezeEval.independentApproverCount,
    gates
  };
}

export function simulateReleaseWhatIf(
  train: ReleaseTrainRecord,
  input: WhatIfReleaseInput,
  ledger: RollbackReceiptEntry[] = [],
  ledgerVerification?: LedgerVerificationResult
): WhatIfSimulationResult {
  const before = evaluateReleaseTrain(train, ledger, ledgerVerification);
  const simulated: ReleaseTrainRecord = JSON.parse(JSON.stringify(train)) as ReleaseTrainRecord;
  const appliedActions: string[] = [];

  if (input.migrationStrategy) {
    simulated.schemaMigration.strategy = input.migrationStrategy;
    if (input.migrationStrategy === 'ZERO_DOWNTIME_EXPAND_CONTRACT') {
      simulated.schemaMigration.ddlPreview =
        'ALTER TABLE checkout_orders ADD COLUMN payment_token_v2 VARCHAR(128) NULL; -- expand-contract';
      simulated.schemaMigration.dualReadWindowHours = Math.max(
        24,
        simulated.schemaMigration.dualReadWindowHours
      );
      simulated.schemaMigration.backwardDryRunExitCode = 0;
    } else if (input.migrationStrategy === 'ADDITIVE_ONLY') {
      simulated.schemaMigration.ddlPreview =
        'CREATE INDEX CONCURRENTLY idx_orders_token_v2 ON checkout_orders (payment_token_v2);';
      simulated.schemaMigration.backwardDryRunExitCode = 0;
    }
    appliedActions.push(`Migration strategy -> ${input.migrationStrategy}`);
  }

  if (typeof input.backwardDryRunPassed === 'boolean') {
    simulated.schemaMigration.backwardDryRunExitCode = input.backwardDryRunPassed ? 0 : 2;
    appliedActions.push(
      `Backward rollback dry-run -> ${input.backwardDryRunPassed ? 'EXIT 0' : 'EXIT 2'}`
    );
  }

  if (typeof input.canaryStagePercent === 'number' && !Number.isNaN(input.canaryStagePercent)) {
    simulated.canary.stagePercent = clamp(Math.round(input.canaryStagePercent), 1, 100);
    appliedActions.push(`Canary ring -> ${simulated.canary.stagePercent}%`);
  }

  if (typeof input.p99LatencyDeltaMs === 'number' && !Number.isNaN(input.p99LatencyDeltaMs)) {
    simulated.canary.canaryP99Ms = Math.max(
      simulated.canary.baselineP99Ms,
      simulated.canary.baselineP99Ms + input.p99LatencyDeltaMs
    );
    appliedActions.push(`p99 latency delta -> +${input.p99LatencyDeltaMs}ms`);
  }

  if (
    typeof input.errorBudgetBurnPctPerHr === 'number' &&
    !Number.isNaN(input.errorBudgetBurnPctPerHr)
  ) {
    simulated.canary.errorBudgetBurnPctPerHr = clamp(input.errorBudgetBurnPctPerHr, 0, 25);
    appliedActions.push(`Error-budget burn -> ${simulated.canary.errorBudgetBurnPctPerHr}%/hr`);
  }

  if (input.outsideFreezeWindow) {
    simulated.freezePolicy.inFreezeWindow = false;
    simulated.freezePolicy.activeFreezeWindow = null;
    simulated.freezePolicy.peakTrafficLoadPct = Math.min(
      simulated.freezePolicy.peakTrafficLoadPct,
      58
    );
    appliedActions.push('Shifted rollout slot outside UTC freeze window');
  }

  if (input.addIndependentQuorumSignoff) {
    const existingIds = new Set(simulated.freezePolicy.quorumApprovals.map((a) => a.accountId));
    for (const candidate of [simulated.releaseCaptain, simulated.onCallOwner]) {
      if (!existingIds.has(candidate.accountId) && candidate.accountId !== simulated.author.accountId) {
        simulated.freezePolicy.quorumApprovals.push({
          accountId: candidate.accountId,
          displayName: candidate.displayName,
          role: candidate.role,
          graphNodeId: candidate.graphNodeId,
          approvedAtUtc: '2026-12-03T18:05:00Z'
        });
        existingIds.add(candidate.accountId);
      }
    }
    appliedActions.push('Added independent Release Captain + On-Call quorum sign-offs');
  }

  const after = evaluateReleaseTrain(simulated, ledger, ledgerVerification);
  const recommendations = after.gates
    .filter((g) => g.status !== 'PASS')
    .map((g) => `${g.title}: ${g.remediation}`);

  if (recommendations.length === 0) {
    recommendations.push(
      `All 4 release gates pass (${after.readinessScore}/100). Dispatch approve_canary via Rovo MCP to mint SHA-256 receipt.`
    );
  }

  return {
    trainId: train.trainId,
    appliedActions,
    before,
    after,
    scoreDelta: after.readinessScore - before.readinessScore,
    blastDelta: after.blastRadiusScore - before.blastRadiusScore,
    recommendations
  };
}
