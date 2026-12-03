import assert from 'node:assert/strict';
import test from 'node:test';
import { cloneTrains, findTrainByKeyOrId } from '../src/shared/fixtures';
import {
  computeBlastRadiusScore,
  evaluateReleaseTrain,
  simulateReleaseWhatIf
} from '../src/shared/releaseEngine';
import { buildSeedReceipts, verifyReceiptChain } from '../src/shared/rollbackLedger';

test('fixtures provide 4 distinct release trains and resolve by trainId, jiraIssueKey, and serviceId', () => {
  const trains = cloneTrains();
  assert.equal(trains.length, 4);
  assert.equal(findTrainByKeyOrId(trains, 'REL-804').trainId, 'TRAIN-2026.12.03-A');
  assert.equal(findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B').jiraIssueKey, 'REL-809');
  assert.equal(findTrainByKeyOrId(trains, 'ledger-settlement').trainId, 'TRAIN-2026.12.03-C');
  assert.equal(findTrainByKeyOrId(trains, 'UNKNOWN-KEY').trainId, 'TRAIN-2026.12.03-A');
});

test('TRAIN-2026.12.03-A blocks on DROP_COLUMN, high canary blast, UTC freeze, and solo author approval', () => {
  const trains = cloneTrains();
  const trainA = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-A');
  const receipts = buildSeedReceipts(trains);
  const ledger = receipts[trainA.trainId];
  const ev = evaluateReleaseTrain(trainA, ledger, verifyReceiptChain(ledger));

  assert.equal(ev.verdict, 'BLOCKED_HOLD_MIGRATION');
  assert.equal(ev.recommendedControl, 'hold_migration');
  assert.equal(ev.authorSoloApprovalBlocked, true);
  assert.equal(ev.independentApproverCount, 0);
  assert.ok(ev.blastRadiusScore >= 65);
  assert.equal(ev.gates.length, 4);
  assert.equal(ev.gates[0].status, 'FAIL');
  assert.equal(ev.gates[1].status, 'FAIL');
  assert.equal(ev.gates[2].status, 'FAIL');
  assert.equal(ev.gates[3].status, 'PASS');
});

test('TRAIN-2026.12.03-B passes all 4 gates with READY_TO_ADVANCE and approve_canary', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  const receipts = buildSeedReceipts(trains);
  const ledger = receipts[trainB.trainId];
  const ev = evaluateReleaseTrain(trainB, ledger, verifyReceiptChain(ledger));

  assert.equal(ev.verdict, 'READY_TO_ADVANCE');
  assert.equal(ev.recommendedControl, 'approve_canary');
  assert.equal(ev.readinessScore, 100);
  assert.equal(ev.authorSoloApprovalBlocked, false);
  assert.equal(ev.independentApproverCount, 2);
  assert.ok(ev.blastRadiusScore < 38);
  assert.ok(ev.gates.every((g) => g.status === 'PASS'));
});

test('TRAIN-2026.12.03-C enters CANARY_HOLD_REVIEW when partial quorum and moderate blast exist', () => {
  const trains = cloneTrains();
  const trainC = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-C');
  const ev = evaluateReleaseTrain(trainC, [], verifyReceiptChain([]));

  assert.equal(ev.verdict, 'CANARY_HOLD_REVIEW');
  assert.equal(ev.recommendedControl, 'generate_postrelease_check');
  assert.equal(ev.independentApproverCount, 1);
  assert.ok(ev.readinessScore >= 55 && ev.readinessScore < 85);
});

test('TRAIN-2026.12.03-D blocks on LOCK_TABLE_ALTER and unverified feature-flag kill switch', () => {
  const trains = cloneTrains();
  const trainD = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-D');
  const ev = evaluateReleaseTrain(trainD, [], verifyReceiptChain([]));

  assert.equal(ev.verdict, 'BLOCKED_HOLD_MIGRATION');
  assert.equal(ev.gates[0].status, 'FAIL');
  assert.equal(ev.gates[3].status, 'FAIL');
});

test('Schema gate flags destructive SQL patterns even if strategy label claims ADDITIVE_ONLY', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  trainB.schemaMigration.strategy = 'ADDITIVE_ONLY';
  trainB.schemaMigration.ddlPreview = 'TRUNCATE TABLE edge_sessions;';
  const ev = evaluateReleaseTrain(trainB, [], verifyReceiptChain([]));
  assert.equal(ev.gates[0].status, 'FAIL');
  assert.equal(ev.verdict, 'BLOCKED_HOLD_MIGRATION');
});

test('Schema gate warns when ZERO_DOWNTIME_EXPAND_CONTRACT dual-read window is under 24h', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  trainB.schemaMigration.dualReadWindowHours = 8;
  const receipts = buildSeedReceipts(trains);
  const ev = evaluateReleaseTrain(trainB, receipts[trainB.trainId], verifyReceiptChain(receipts[trainB.trainId]));
  assert.equal(ev.gates[0].status, 'WARN');
});

test('Forward dry-run non-zero exit fails schema gate', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  trainB.schemaMigration.forwardDryRunExitCode = 1;
  const ev = evaluateReleaseTrain(trainB, [], verifyReceiptChain([]));
  assert.equal(ev.gates[0].status, 'FAIL');
});

test('Backward dry-run non-zero exit fails schema gate', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  trainB.schemaMigration.backwardDryRunExitCode = 3;
  const ev = evaluateReleaseTrain(trainB, [], verifyReceiptChain([]));
  assert.equal(ev.gates[0].status, 'FAIL');
});

test('computeBlastRadiusScore increases monotonically with canary stage and p99 latency', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  const lowBlast = computeBlastRadiusScore(train);

  train.canary.stagePercent = 50;
  const midBlast = computeBlastRadiusScore(train);
  assert.ok(midBlast > lowBlast);

  train.canary.canaryP99Ms += 45;
  const highBlast = computeBlastRadiusScore(train);
  assert.ok(highBlast > midBlast);
});

test('Canary gate fails when p99 delta >= 45ms even at small stage percent', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  trainB.canary.canaryP99Ms = trainB.canary.baselineP99Ms + 50;
  const ev = evaluateReleaseTrain(trainB, [], verifyReceiptChain([]));
  assert.equal(ev.gates[1].status, 'FAIL');
});

test('Canary gate fails when error-budget burn >= 5.0%/hr', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  trainB.canary.errorBudgetBurnPctPerHr = 5.5;
  const ev = evaluateReleaseTrain(trainB, [], verifyReceiptChain([]));
  assert.equal(ev.gates[1].status, 'FAIL');
});

test('Freeze gate warns when peak traffic load >= 80% outside freeze window', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  trainB.freezePolicy.peakTrafficLoadPct = 84;
  const receipts = buildSeedReceipts(trains);
  const ev = evaluateReleaseTrain(trainB, receipts[trainB.trainId], verifyReceiptChain(receipts[trainB.trainId]));
  assert.equal(ev.gates[2].status, 'WARN');
});

test('Missing previousGoodSha fails rollback gate', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  trainB.previousGoodSha = trainB.commitSha;
  const ev = evaluateReleaseTrain(trainB, [], verifyReceiptChain([]));
  assert.equal(ev.gates[3].status, 'FAIL');
});

test('simulateReleaseWhatIf transforms blocked TRAIN-2026.12.03-A into READY_TO_ADVANCE without mutating input', () => {
  const trains = cloneTrains();
  const trainA = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-A');
  const receipts = buildSeedReceipts(trains);
  const ledger = receipts[trainA.trainId];
  const verification = verifyReceiptChain(ledger);

  const sim = simulateReleaseWhatIf(
    trainA,
    {
      migrationStrategy: 'ZERO_DOWNTIME_EXPAND_CONTRACT',
      backwardDryRunPassed: true,
      canaryStagePercent: 5,
      p99LatencyDeltaMs: 8,
      errorBudgetBurnPctPerHr: 1.0,
      outsideFreezeWindow: true,
      addIndependentQuorumSignoff: true
    },
    ledger,
    verification
  );

  assert.equal(sim.before.verdict, 'BLOCKED_HOLD_MIGRATION');
  assert.equal(sim.after.verdict, 'READY_TO_ADVANCE');
  assert.equal(sim.after.recommendedControl, 'approve_canary');
  assert.ok(sim.scoreDelta > 60);
  assert.ok(sim.blastDelta < -30);
  assert.equal(trainA.schemaMigration.strategy, 'DROP_COLUMN');
  assert.equal(trainA.freezePolicy.inFreezeWindow, true);
});

test('simulateReleaseWhatIf clamps extreme canary percentages and negative burn values cleanly', () => {
  const trains = cloneTrains();
  const trainC = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-C');
  const sim = simulateReleaseWhatIf(trainC, {
    canaryStagePercent: 500,
    errorBudgetBurnPctPerHr: -10
  });
  assert.ok(sim.appliedActions.includes('Canary ring -> 100%'));
  assert.ok(sim.appliedActions.includes('Error-budget burn -> 0%/hr'));
});
