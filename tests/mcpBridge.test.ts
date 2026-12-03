import assert from 'node:assert/strict';
import test from 'node:test';
import {
  dispatchReleaseControlAction,
  evaluateReleaseTrainAction,
  inspectBlastRadiusAction,
  simulateReleaseWhatIfAction
} from '../src/forge/rovoActions';
import { cloneTrains } from '../src/shared/fixtures';
import { dispatchMcpTool } from '../src/shared/mcpBridge';
import { buildSeedReceipts } from '../src/shared/rollbackLedger';

test('dispatchMcpTool evaluate-release-train returns 5-step trace and Teamwork Graph citations', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  const res = dispatchMcpTool(
    'evaluate-release-train',
    { trainOrIssueKey: 'REL-804' },
    { trains, receipts }
  );

  assert.equal(res.ok, true);
  assert.equal(res.tool, 'evaluate-release-train');
  assert.equal(res.reasoningTrace.length, 5);
  assert.ok(res.citations.jiraKeys.includes('REL-804'));
  assert.ok(res.citations.confluenceIds.includes('CONF-ADR-804'));
  assert.ok(res.citations.teamworkGraphNodes.includes('tg:service:checkout-core'));
});

test('dispatchMcpTool simulate-release-whatif runs non-destructive What-If evaluation', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  const res = dispatchMcpTool(
    'simulate-release-whatif',
    {
      trainOrIssueKey: 'TRAIN-2026.12.03-A',
      migrationStrategy: 'ZERO_DOWNTIME_EXPAND_CONTRACT',
      backwardDryRunPassed: true,
      canaryStagePercent: 5,
      p99LatencyDeltaMs: 10,
      errorBudgetBurnPctPerHr: 1.2,
      outsideFreezeWindow: true,
      addIndependentQuorumSignoff: true
    },
    { trains, receipts }
  );

  assert.equal(res.ok, true);
  assert.match(res.summary, /READY_TO_ADVANCE/);
  assert.equal(res.reasoningTrace.length, 5);
});

test('dispatchMcpTool inspect-blast-radius returns Teamwork Graph nodes and affected teams', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  const res = dispatchMcpTool(
    'inspect-blast-radius',
    { trainOrIssueKey: 'TRAIN-2026.12.03-A', maxDepth: 2 },
    { trains, receipts }
  );

  assert.equal(res.ok, true);
  assert.match(res.summary, /Tier-0/);
  assert.ok(res.citations.teamworkGraphNodes.includes('tg:service:payment-gateway'));
});

test('dispatchMcpTool dispatch-release-control executes generate_postrelease_check and approve_canary', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);

  const checkRes = dispatchMcpTool(
    'dispatch-release-control',
    {
      trainOrIssueKey: 'TRAIN-2026.12.03-C',
      controlAction: 'generate_postrelease_check',
      actorId: 'usr-cap-elena',
      actorName: 'Elena Rostova',
      actorRole: 'Release Captain',
      rationale: 'Generated 30-minute post-release error-budget and index lock check.'
    },
    { trains, receipts, nowIso: '2026-12-03T13:00:00Z' }
  );
  assert.equal(checkRes.ok, true);
  assert.equal(receipts['TRAIN-2026.12.03-C'].length, 1);

  const approveRes = dispatchMcpTool(
    'dispatch-release-control',
    {
      trainOrIssueKey: 'TRAIN-2026.12.03-B',
      controlAction: 'approve_canary',
      actorId: 'usr-sre-kenji',
      actorName: 'Kenji Sato',
      actorRole: 'On-Call Service Owner',
      rationale: 'Promoted auth-edge-gateway canary from 5% to 25% after clean p99 telemetry.'
    },
    { trains, receipts, nowIso: '2026-12-03T13:05:00Z' }
  );
  assert.equal(approveRes.ok, true);
  assert.equal(receipts['TRAIN-2026.12.03-B'].length, 2);
});

test('dispatchMcpTool dispatch-release-control rejects author solo-approval', () => {
  const trains = cloneTrains();
  const receipts = buildSeedReceipts(trains);
  const res = dispatchMcpTool(
    'dispatch-release-control',
    {
      trainOrIssueKey: 'TRAIN-2026.12.03-B',
      controlAction: 'approve_canary',
      actorId: 'usr-dev-liam',
      actorName: 'Liam O\'Connor',
      rationale: 'Attempting self-approval of auth edge canary.'
    },
    { trains, receipts }
  );
  assert.equal(res.ok, false);
  assert.match(res.error ?? '', /Separation of duties/);
});

test('Forge Rovo action handlers unwrap event.payload and delegate cleanly', async () => {
  const evalOut = await evaluateReleaseTrainAction({ payload: { trainOrIssueKey: 'REL-809' } });
  assert.equal(evalOut.ok, true);
  assert.equal(evalOut.tool, 'evaluate-release-train');

  const simOut = await simulateReleaseWhatIfAction({
    payload: { trainOrIssueKey: 'REL-804', migrationStrategy: 'ZERO_DOWNTIME_EXPAND_CONTRACT' }
  });
  assert.equal(simOut.ok, true);

  const blastOut = await inspectBlastRadiusAction({ payload: { trainOrIssueKey: 'REL-812', maxDepth: 1 } });
  assert.equal(blastOut.ok, true);

  const ctrlOut = await dispatchReleaseControlAction({
    payload: {
      trainOrIssueKey: 'REL-809',
      controlAction: 'generate_postrelease_check',
      actorId: 'usr-cap-elena',
      actorName: 'Elena Rostova',
      rationale: 'Recorded post-release verification checklist via Forge action.'
    }
  });
  assert.equal(ctrlOut.ok, true);
});
