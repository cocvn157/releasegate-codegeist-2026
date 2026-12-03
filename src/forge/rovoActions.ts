import { dispatchMcpTool } from '../shared/mcpBridge';
import type { McpControlCommand } from '../shared/types';
import { loadTrainsAndReceipts, persistReleaseControlReceipt } from './forgeDataService';

function extractPayload(event: unknown): Record<string, unknown> {
  if (!event || typeof event !== 'object') return {};
  const obj = event as Record<string, unknown>;
  if (obj.payload && typeof obj.payload === 'object') {
    return obj.payload as Record<string, unknown>;
  }
  return obj;
}

export async function evaluateReleaseTrainAction(event: unknown) {
  const args = extractPayload(event);
  const { trains, receipts } = await loadTrainsAndReceipts();
  return dispatchMcpTool('evaluate-release-train', args, { trains, receipts });
}

export async function simulateReleaseWhatIfAction(event: unknown) {
  const args = extractPayload(event);
  const { trains, receipts } = await loadTrainsAndReceipts();
  return dispatchMcpTool('simulate-release-whatif', args, { trains, receipts });
}

export async function inspectBlastRadiusAction(event: unknown) {
  const args = extractPayload(event);
  const { trains, receipts } = await loadTrainsAndReceipts();
  return dispatchMcpTool('inspect-blast-radius', args, { trains, receipts });
}

export async function dispatchReleaseControlAction(event: unknown) {
  const args = extractPayload(event);
  const { trains, receipts } = await loadTrainsAndReceipts();
  const persisted = await persistReleaseControlReceipt({
    trainOrIssueKey: String(args.trainOrIssueKey ?? 'TRAIN-2026.12.03-A'),
    controlAction: String(args.controlAction ?? 'hold_migration') as McpControlCommand,
    actorId: String(args.actorId ?? ''),
    actorName: String(args.actorName ?? ''),
    actorRole: typeof args.actorRole === 'string' ? args.actorRole : 'Release Captain',
    rationale: String(args.rationale ?? ''),
    postJiraComment: Boolean(args.postJiraComment)
  });

  if (!persisted.ok) {
    return dispatchMcpTool('dispatch-release-control', args, { trains, receipts });
  }

  receipts[persisted.train.trainId] = persisted.ledger;
  return dispatchMcpTool(
    'evaluate-release-train',
    { trainOrIssueKey: persisted.train.trainId },
    { trains, receipts }
  );
}
