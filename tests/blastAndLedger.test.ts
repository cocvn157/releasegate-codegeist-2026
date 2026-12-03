import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBlastRadiusGraph } from '../src/shared/blastGraph';
import { cloneTrains, findTrainByKeyOrId } from '../src/shared/fixtures';
import { evaluateReleaseTrain } from '../src/shared/releaseEngine';
import {
  appendRollbackReceipt,
  buildSeedReceipts,
  exportReleaseBriefAdf,
  exportReleaseBriefMarkdown,
  sha256Hex,
  tamperReceiptForDrill,
  verifyReceiptChain
} from '../src/shared/rollbackLedger';

test('sha256Hex matches FIPS 180-4 NIST test vectors', () => {
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
});

test('buildBlastRadiusGraph builds cycle-free Teamwork Graph topology at depth 1 and 2', () => {
  const trains = cloneTrains();
  const trainA = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-A');
  const ev = evaluateReleaseTrain(trainA, [], verifyReceiptChain([]));

  const depth2 = buildBlastRadiusGraph(trainA, ev, 2);
  assert.equal(depth2.tier0ImpactCount, 2);
  assert.equal(depth2.affectedTeams.length, 3);
  assert.ok(depth2.nodes.some((n) => n.kind === 'team'));
  assert.ok(depth2.edges.length >= 6);

  const depth1 = buildBlastRadiusGraph(trainA, ev, 1);
  assert.equal(depth1.nodes.some((n) => n.kind === 'team'), false);
  assert.ok(depth1.nodes.some((n) => n.kind === 'dependent'));
});

test('buildSeedReceipts generates valid SHA-256 chains for seed trains', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);

  const verA = verifyReceiptChain(receipts['TRAIN-2026.12.03-A']);
  assert.equal(verA.valid, true);
  assert.equal(verA.entryCount, 1);

  const verB = verifyReceiptChain(receipts['TRAIN-2026.12.03-B']);
  assert.equal(verB.valid, true);
  assert.equal(verB.entryCount, 1);

  const verEmpty = verifyReceiptChain(receipts['TRAIN-2026.12.03-C']);
  assert.equal(verEmpty.valid, true);
  assert.equal(verEmpty.entryCount, 0);
});

test('appendRollbackReceipt blocks train author from executing approve_canary', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  const receipts = buildSeedReceipts(trains);
  const ledger = receipts[trainB.trainId];
  const ev = evaluateReleaseTrain(trainB, ledger, verifyReceiptChain(ledger));

  const res = appendRollbackReceipt(trainB, ev, ledger, {
    controlAction: 'approve_canary',
    actorId: trainB.author.accountId,
    actorName: trainB.author.displayName,
    rationale: 'Self approving my own auth session canary rollout.'
  });

  assert.equal(res.ok, false);
  assert.match(res.error ?? '', /Separation of duties/);
});

test('appendRollbackReceipt blocks approve_canary when train has BLOCKED_HOLD_MIGRATION verdict', () => {
  const trains = cloneTrains();
  const trainA = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-A');
  const receipts = buildSeedReceipts(trains);
  const ledger = receipts[trainA.trainId];
  const ev = evaluateReleaseTrain(trainA, ledger, verifyReceiptChain(ledger));

  const res = appendRollbackReceipt(trainA, ev, ledger, {
    controlAction: 'approve_canary',
    actorId: trainA.releaseCaptain.accountId,
    actorName: trainA.releaseCaptain.displayName,
    rationale: 'Attempting canary advance despite DROP_COLUMN blocker.'
  });

  assert.equal(res.ok, false);
  assert.match(res.error ?? '', /hard blockers/);
});

test('appendRollbackReceipt allows hold_migration and chains prevHash -> hash cleanly', () => {
  const trains = cloneTrains();
  const trainA = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-A');
  const receipts = buildSeedReceipts(trains);
  const ledger = receipts[trainA.trainId];
  const ev = evaluateReleaseTrain(trainA, ledger, verifyReceiptChain(ledger));

  const res = appendRollbackReceipt(trainA, ev, ledger, {
    controlAction: 'hold_migration',
    actorId: trainA.releaseCaptain.accountId,
    actorName: trainA.releaseCaptain.displayName,
    actorRole: 'Release Captain',
    rationale: 'Holding migration until DROP_COLUMN is converted to expand-contract.',
    recordedAtUtc: '2026-12-03T15:30:00Z'
  });

  assert.equal(res.ok, true);
  assert.equal(res.ledger.length, 2);
  assert.equal(res.ledger[1].prevHash, res.ledger[0].hash);
  assert.equal(res.verification.valid, true);
});

test('appendRollbackReceipt rejects short rationale or missing actor fields', () => {
  const trains = cloneTrains();
  const trainC = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-C');
  const ev = evaluateReleaseTrain(trainC, [], verifyReceiptChain([]));

  const missingActor = appendRollbackReceipt(trainC, ev, [], {
    controlAction: 'generate_postrelease_check',
    actorId: '',
    actorName: '',
    rationale: 'Valid length rationale text.'
  });
  assert.equal(missingActor.ok, false);

  const shortRationale = appendRollbackReceipt(trainC, ev, [], {
    controlAction: 'generate_postrelease_check',
    actorId: trainC.releaseCaptain.accountId,
    actorName: trainC.releaseCaptain.displayName,
    rationale: 'Too short'
  });
  assert.equal(shortRationale.ok, false);
});

test('tamperReceiptForDrill detects SHA-256 chain corruption and sequence gaps', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  const tampered = tamperReceiptForDrill(receipts['TRAIN-2026.12.03-B']);
  const verification = verifyReceiptChain(tampered);
  assert.equal(verification.valid, false);
  assert.equal(verification.brokenAtSeq, 1);
  assert.match(verification.reason, /tampered/);

  const gapLedger = [{ ...receipts['TRAIN-2026.12.03-B'][0], seq: 2 }];
  const gapVerification = verifyReceiptChain(gapLedger);
  assert.equal(gapVerification.valid, false);
  assert.match(gapVerification.reason, /Sequence gap/);
});

test('exportReleaseBriefMarkdown and exportReleaseBriefAdf produce valid Jira ADF v1 and Markdown', () => {
  const trains = cloneTrains();
  const trainB = findTrainByKeyOrId(trains, 'TRAIN-2026.12.03-B');
  const receipts = buildSeedReceipts(trains);
  const ledger = receipts[trainB.trainId];
  const ev = evaluateReleaseTrain(trainB, ledger, verifyReceiptChain(ledger));
  const blast = buildBlastRadiusGraph(trainB, ev, 2);

  const md = exportReleaseBriefMarkdown(trainB, ev, blast, ledger);
  assert.match(md, /TRAIN-2026\.12\.03-B/);
  assert.match(md, /READY_TO_ADVANCE/);
  assert.match(md, /Hard Release Gates/);

  const adf = exportReleaseBriefAdf(trainB, ev, blast, ledger);
  assert.equal(adf.version, 1);
  assert.equal(adf.type, 'doc');
  assert.ok(Array.isArray(adf.content));
  assert.equal(adf.content[2].type, 'bulletList');
});
