import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBlastRadiusGraph } from '../src/shared/blastGraph';
import { cloneTrains, findTrainByKeyOrId } from '../src/shared/fixtures';
import { dispatchMcpTool } from '../src/shared/mcpBridge';
import {
  computeBlastRadiusScore,
  evaluateReleaseTrain,
  simulateReleaseWhatIf
} from '../src/shared/releaseEngine';
import {
  appendRollbackReceipt,
  buildSeedReceipts,
  exportReleaseBriefAdf,
  exportReleaseBriefMarkdown,
  sha256Hex,
  verifyReceiptChain
} from '../src/shared/rollbackLedger';

test('findTrainByKeyOrId trims whitespace and matches case-insensitively', () => {
  const trains = cloneTrains();
  assert.equal(findTrainByKeyOrId(trains, '  rel-815 ').trainId, 'TRAIN-2026.12.03-D');
  assert.equal(findTrainByKeyOrId(trains, 'auth-edge-gateway').jiraIssueKey, 'REL-809');
  assert.equal(findTrainByKeyOrId(trains, null).trainId, 'TRAIN-2026.12.03-A');
});

test('Schema gate detects DROP TABLE and ALTER COLUMN TYPE destructive SQL', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  train.schemaMigration.ddlPreview = 'DROP TABLE edge_sessions;';
  const ev1 = evaluateReleaseTrain(train, [], verifyReceiptChain([]));
  assert.equal(ev1.gates[0].status, 'FAIL');

  train.schemaMigration.ddlPreview = 'ALTER TABLE edge_sessions ALTER COLUMN token TYPE text;';
  const ev2 = evaluateReleaseTrain(train, [], verifyReceiptChain([]));
  assert.equal(ev2.gates[0].status, 'FAIL');
});

test('Schema gate allows ADDITIVE_ONLY with 0 dual-read hours when dry-runs pass', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  train.schemaMigration.strategy = 'ADDITIVE_ONLY';
  train.schemaMigration.ddlPreview = 'CREATE INDEX CONCURRENTLY idx_edge ON edge_sessions (id);';
  train.schemaMigration.dualReadWindowHours = 0;
  const receipts = buildSeedReceipts(trains);
  const ev = evaluateReleaseTrain(train, receipts[train.trainId], verifyReceiptChain(receipts[train.trainId]));
  assert.equal(ev.gates[0].status, 'PASS');
});

test('Canary gate warns on moderate p99 delta (20..44ms) and moderate burn (2.5..4.9%/hr)', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  train.canary.canaryP99Ms = train.canary.baselineP99Ms + 24;
  train.canary.errorBudgetBurnPctPerHr = 2.8;
  const ev = evaluateReleaseTrain(train, [], verifyReceiptChain([]));
  assert.equal(ev.gates[1].status, 'WARN');
});

test('computeBlastRadiusScore weighs SHARED_DB higher than ASYNC_EVENT', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  train.downstreamDependents[0].coupling = 'ASYNC_EVENT';
  const asyncBlast = computeBlastRadiusScore(train);

  train.downstreamDependents[0].coupling = 'SHARED_DB';
  const sharedDbBlast = computeBlastRadiusScore(train);
  assert.ok(sharedDbBlast >= asyncBlast);
});

test('Freeze gate deduplicates repeated approvals from the same non-author account', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-812');
  const dup = { ...train.freezePolicy.quorumApprovals[0] };
  train.freezePolicy.quorumApprovals.push(dup);
  const ev = evaluateReleaseTrain(train, [], verifyReceiptChain([]));
  assert.equal(ev.independentApproverCount, 1);
  assert.equal(ev.gates[2].status, 'WARN');
});

test('Freeze gate fails when inFreezeWindow is true even with 2 independent approvers', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  train.freezePolicy.inFreezeWindow = true;
  train.freezePolicy.activeFreezeWindow = 'GLOBAL_PEAK_UTC';
  const ev = evaluateReleaseTrain(train, [], verifyReceiptChain([]));
  assert.equal(ev.gates[2].status, 'FAIL');
  assert.equal(ev.verdict, 'BLOCKED_HOLD_MIGRATION');
});

test('Rollback gate fails when ledger verification is invalid', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  const receipts = buildSeedReceipts(trains);
  const badVerification = {
    valid: false,
    entryCount: 1,
    brokenAtSeq: 1,
    reason: 'Tampered',
    latestHash: 'bad'
  };
  const ev = evaluateReleaseTrain(train, receipts[train.trainId], badVerification);
  assert.equal(ev.gates[3].status, 'FAIL');
});

test('simulateReleaseWhatIf supports ADDITIVE_ONLY and backwardDryRunPassed false', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  const sim = simulateReleaseWhatIf(train, {
    migrationStrategy: 'ADDITIVE_ONLY',
    backwardDryRunPassed: false
  });
  assert.equal(sim.after.gates[0].status, 'FAIL');
  assert.equal(sim.after.verdict, 'BLOCKED_HOLD_MIGRATION');
});

test('buildBlastRadiusGraph marks SHARED_DB dependent FAIL when schema gate fails', () => {
  const trains = cloneTrains();
  const trainA = findTrainByKeyOrId(trains, 'REL-804');
  const ev = evaluateReleaseTrain(trainA, [], verifyReceiptChain([]));
  const graph = buildBlastRadiusGraph(trainA, ev, 2);
  const invoiceNode = graph.nodes.find((n) => n.id === 'tg:service:invoice-ledger');
  assert.equal(invoiceNode?.status, 'FAIL');
});

test('buildBlastRadiusGraph handles single dependent cleanly without NaN coordinates', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  train.downstreamDependents = [train.downstreamDependents[0]];
  const ev = evaluateReleaseTrain(train, [], verifyReceiptChain([]));
  const graph = buildBlastRadiusGraph(train, ev, 2);
  assert.ok(graph.nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y)));
});

test('sha256Hex handles multi-byte UTF-8 payloads deterministically', () => {
  const h1 = sha256Hex('ReleaseGate Rovo — kiểm tra chữ ký');
  const h2 = sha256Hex('ReleaseGate Rovo — kiểm tra chữ ký');
  assert.equal(h1.length, 64);
  assert.equal(h1, h2);
});

test('appendRollbackReceipt rejects appending onto a corrupted existing ledger', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  const receipts = buildSeedReceipts(trains);
  const corrupted = [{ ...receipts[train.trainId][0], hash: '0'.repeat(64) }];
  const ev = evaluateReleaseTrain(train, corrupted, verifyReceiptChain(corrupted));
  const res = appendRollbackReceipt(train, ev, corrupted, {
    controlAction: 'generate_postrelease_check',
    actorId: 'usr-cap-elena',
    actorName: 'Elena Rostova',
    rationale: 'Attempting append on broken chain.'
  });
  assert.equal(res.ok, false);
  assert.match(res.error ?? '', /Existing ledger integrity failure/);
});

test('verifyReceiptChain detects prevHash mismatch on second entry', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-809');
  const receipts = buildSeedReceipts(trains);
  const ev = evaluateReleaseTrain(train, receipts[train.trainId], verifyReceiptChain(receipts[train.trainId]));
  const res = appendRollbackReceipt(train, ev, receipts[train.trainId], {
    controlAction: 'generate_postrelease_check',
    actorId: 'usr-cap-elena',
    actorName: 'Elena Rostova',
    rationale: 'Valid second entry for prevHash tamper test.'
  });
  assert.equal(res.ok, true);
  const broken = res.ledger.map((e) => ({ ...e }));
  broken[1].prevHash = 'f'.repeat(64);
  const ver = verifyReceiptChain(broken);
  assert.equal(ver.valid, false);
  assert.equal(ver.brokenAtSeq, 2);
});

test('exportReleaseBriefMarkdown and exportReleaseBriefAdf handle empty receipt ledger', () => {
  const trains = cloneTrains();
  const train = findTrainByKeyOrId(trains, 'REL-812');
  const ev = evaluateReleaseTrain(train, [], verifyReceiptChain([]));
  const graph = buildBlastRadiusGraph(train, ev, 2);
  const md = exportReleaseBriefMarkdown(train, ev, graph, []);
  const adf = exportReleaseBriefAdf(train, ev, graph, []);
  assert.match(md, /No SHA-256 control receipt recorded yet/);
  assert.match(JSON.stringify(adf), /No receipt yet/);
});

test('dispatchMcpTool handles invalid controlAction by defaulting safely to hold_migration', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  const res = dispatchMcpTool(
    'dispatch-release-control',
    {
      trainOrIssueKey: 'REL-812',
      controlAction: 'unknown_command',
      actorId: 'usr-cap-elena',
      actorName: 'Elena Rostova',
      rationale: 'Holding migration due to unrecognised external command.'
    },
    { trains, receipts }
  );
  assert.equal(res.ok, true);
  assert.match(res.summary, /hold_migration/);
});

test('dispatchMcpTool simulate-release-whatif handles empty override args cleanly', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  const res = dispatchMcpTool(
    'simulate-release-whatif',
    { trainOrIssueKey: 'REL-809' },
    { trains, receipts }
  );
  assert.equal(res.ok, true);
  assert.match(res.summary, /100 -> 100\/100/);
});

test('dispatchMcpTool inspect-blast-radius clamps maxDepth=1 properly', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  const res = dispatchMcpTool(
    'inspect-blast-radius',
    { trainOrIssueKey: 'REL-804', maxDepth: 1 },
    { trains, receipts }
  );
  assert.equal(res.ok, true);
  const blast = res.data.blast as { nodes: Array<{ kind: string }> };
  assert.equal(blast.nodes.some((n) => n.kind === 'team'), false);
});

test('Every seed train has non-empty Confluence ADR, Runbook, and Teamwork Graph URNs', () => {
  const trains = cloneTrains();
  for (const train of trains) {
    assert.ok(train.confluenceAdrPageId.startsWith('CONF-'));
    assert.ok(train.confluenceRunbookPageId.startsWith('CONF-'));
    assert.ok(train.serviceGraphNodeId.startsWith('tg:service:'));
    assert.ok(train.teamGraphNodeId.startsWith('tg:team:'));
    assert.ok(train.downstreamDependents.length >= 2);
  }
});

test('All 4 seed trains produce deterministic evaluations across repeated runs', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  for (const train of trains) {
    const ledger = receipts[train.trainId] ?? [];
    const ev1 = evaluateReleaseTrain(train, ledger, verifyReceiptChain(ledger));
    const ev2 = evaluateReleaseTrain(train, ledger, verifyReceiptChain(ledger));
    assert.deepEqual(ev1, ev2);
  }
});
