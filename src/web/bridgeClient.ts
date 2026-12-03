import { buildBlastRadiusGraph } from '../shared/blastGraph';
import { cloneTrains, findTrainByKeyOrId } from '../shared/fixtures';
import { dispatchMcpTool } from '../shared/mcpBridge';
import { evaluateReleaseTrain, simulateReleaseWhatIf } from '../shared/releaseEngine';
import {
  buildSeedReceipts,
  exportReleaseBriefAdf,
  exportReleaseBriefMarkdown,
  verifyReceiptChain
} from '../shared/rollbackLedger';
import type {
  BlastRadiusAnalysis,
  LedgerVerificationResult,
  McpControlCommand,
  McpToolExecutionResult,
  McpToolName,
  ReleaseEvaluation,
  ReleaseTrainRecord,
  RollbackReceiptEntry,
  WhatIfReleaseInput,
  WhatIfSimulationResult,
  WorkspaceState
} from '../shared/types';

class StandaloneReleaseStore {
  trains: ReleaseTrainRecord[] = cloneTrains();
  receipts: Record<string, RollbackReceiptEntry[]> = buildSeedReceipts(this.trains);

  getWorkspaceState(trainOrIssueKey?: string): WorkspaceState {
    const active = findTrainByKeyOrId(this.trains, trainOrIssueKey ?? 'TRAIN-2026.12.03-A');
    const evaluations: Record<string, ReleaseEvaluation> = {};
    const blastGraphs: Record<string, BlastRadiusAnalysis> = {};
    const ledgerVerifications: Record<string, LedgerVerificationResult> = {};

    for (const train of this.trains) {
      const ledger = this.receipts[train.trainId] ?? [];
      const verification = verifyReceiptChain(ledger);
      const ev = evaluateReleaseTrain(train, ledger, verification);
      evaluations[train.trainId] = ev;
      blastGraphs[train.trainId] = buildBlastRadiusGraph(train, ev, 2);
      ledgerVerifications[train.trainId] = verification;
    }

    return {
      mode: 'standalone-demo',
      activeTrainId: active.trainId,
      activeIssueKey: null,
      activeProjectKey: null,
      trains: this.trains,
      evaluations,
      blastGraphs,
      receipts: this.receipts,
      ledgerVerifications
    };
  }
}

type BridgeModule = typeof import('@forge/bridge');
let bridgeModulePromise: Promise<BridgeModule> | null = null;

function hasForgeBridge(): boolean {
  const g = globalThis as { __bridge?: { callBridge?: unknown } };
  return Boolean(g.__bridge && g.__bridge.callBridge);
}

async function getBridge(): Promise<BridgeModule> {
  if (!bridgeModulePromise) {
    bridgeModulePromise = import('@forge/bridge');
  }
  return bridgeModulePromise;
}

const standaloneStore = new StandaloneReleaseStore();
let isForgeHost: boolean | null = null;

async function detectForgeHost(): Promise<boolean> {
  if (isForgeHost !== null) return isForgeHost;
  try {
    if (!hasForgeBridge()) {
      isForgeHost = false;
      return false;
    }
    const bridge = await getBridge();
    const ctx = await Promise.race([
      bridge.view.getContext(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 650))
    ]);
    isForgeHost = Boolean(ctx && typeof ctx === 'object');
  } catch {
    isForgeHost = false;
  }
  return isForgeHost;
}

async function invokeForge<T>(fnKey: string, payload?: Record<string, unknown>): Promise<T> {
  const bridge = await getBridge();
  const res = await bridge.invoke<T>(fnKey, payload);
  if (res && typeof res === 'object' && 'body' in res) {
    return (res as unknown as { body: T }).body;
  }
  return res as T;
}

export async function fetchWorkspaceState(trainOrIssueKey?: string): Promise<WorkspaceState> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<WorkspaceState>('getWorkspaceState', { trainOrIssueKey });
    } catch {
      // Fall back cleanly if Forge resolver is unavailable
    }
  }
  return standaloneStore.getWorkspaceState(trainOrIssueKey);
}

export async function runWhatIfSimulation(
  trainOrIssueKey: string,
  simulation: WhatIfReleaseInput
): Promise<WhatIfSimulationResult> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<WhatIfSimulationResult>('simulateReleaseWhatIf', {
        trainOrIssueKey,
        simulation
      });
    } catch {
      // Fall back locally
    }
  }
  const train = findTrainByKeyOrId(standaloneStore.trains, trainOrIssueKey);
  const ledger = standaloneStore.receipts[train.trainId] ?? [];
  return simulateReleaseWhatIf(train, simulation, ledger, verifyReceiptChain(ledger));
}

export async function executeMcpToolCall(
  tool: McpToolName,
  args: Record<string, unknown>
): Promise<McpToolExecutionResult> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<McpToolExecutionResult>('runMcpTool', { tool, args });
    } catch {
      // Fall back locally
    }
  }
  return dispatchMcpTool(tool, args, {
    trains: standaloneStore.trains,
    receipts: standaloneStore.receipts,
    nowIso: new Date().toISOString()
  });
}

export async function submitReleaseControl(payload: {
  trainOrIssueKey: string;
  controlAction: McpControlCommand;
  actorId: string;
  actorName: string;
  actorRole?: string;
  rationale: string;
  postJiraComment: boolean;
}): Promise<{
  ok: boolean;
  error?: string;
  ledger: RollbackReceiptEntry[];
  verification: LedgerVerificationResult;
}> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<{
        ok: boolean;
        error?: string;
        ledger: RollbackReceiptEntry[];
        verification: LedgerVerificationResult;
      }>('dispatchReleaseControl', payload);
    } catch {
      // Fall back locally
    }
  }
  const train = findTrainByKeyOrId(standaloneStore.trains, payload.trainOrIssueKey);
  const res = dispatchMcpTool(
    'dispatch-release-control',
    {
      trainOrIssueKey: train.trainId,
      controlAction: payload.controlAction,
      actorId: payload.actorId,
      actorName: payload.actorName,
      actorRole: payload.actorRole ?? 'Release Captain',
      rationale: payload.rationale
    },
    {
      trains: standaloneStore.trains,
      receipts: standaloneStore.receipts,
      nowIso: new Date().toISOString()
    }
  );
  const ledger = standaloneStore.receipts[train.trainId] ?? [];
  return {
    ok: res.ok,
    error: res.error,
    ledger,
    verification: verifyReceiptChain(ledger)
  };
}

export async function generateReleaseBrief(trainOrIssueKey: string): Promise<{
  trainId: string;
  markdown: string;
  adf: ReturnType<typeof exportReleaseBriefAdf>;
}> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<{
        trainId: string;
        markdown: string;
        adf: ReturnType<typeof exportReleaseBriefAdf>;
      }>('exportReleaseBrief', { trainOrIssueKey });
    } catch {
      // Fall back locally
    }
  }
  const train = findTrainByKeyOrId(standaloneStore.trains, trainOrIssueKey);
  const ledger = standaloneStore.receipts[train.trainId] ?? [];
  const verification = verifyReceiptChain(ledger);
  const evaluation = evaluateReleaseTrain(train, ledger, verification);
  const blast = buildBlastRadiusGraph(train, evaluation, 2);
  return {
    trainId: train.trainId,
    markdown: exportReleaseBriefMarkdown(train, evaluation, blast, ledger),
    adf: exportReleaseBriefAdf(train, evaluation, blast, ledger)
  };
}
