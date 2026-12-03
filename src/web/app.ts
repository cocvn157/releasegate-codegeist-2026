import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';

import { buildBlastRadiusGraph } from '../shared/blastGraph';
import { tamperReceiptForDrill, verifyReceiptChain } from '../shared/rollbackLedger';
import type {
  BlastGraphNode,
  GateStatus,
  McpControlCommand,
  McpToolExecutionResult,
  McpToolName,
  MigrationStrategy,
  ReleaseEvaluation,
  ReleaseTrainRecord,
  ReleaseVerdict,
  RollbackReceiptEntry,
  WhatIfReleaseInput,
  WhatIfSimulationResult,
  WorkspaceState
} from '../shared/types';
import {
  executeMcpToolCall,
  fetchWorkspaceState,
  generateReleaseBrief,
  runWhatIfSimulation,
  submitReleaseControl
} from './bridgeClient';

type TabKey = 'gates' | 'blast' | 'rovo';

interface AppState {
  workspace: WorkspaceState | null;
  activeTab: TabKey;
  selectedTrainId: string;
  whatIfInput: WhatIfReleaseInput;
  whatIfResult: WhatIfSimulationResult | null;
  blastDepth: 1 | 2;
  selectedNodeId: string | null;
  mcpTool: McpToolName;
  mcpResult: McpToolExecutionResult | null;
  controlAction: McpControlCommand;
  actorId: string;
  rationale: string;
  postJiraComment: boolean;
  controlFeedback: { ok: boolean; text: string } | null;
  tamperDrillActive: boolean;
  tamperedLedger: RollbackReceiptEntry[] | null;
  exportFormat: 'markdown' | 'adf' | null;
  exportText: string;
}

const state: AppState = {
  workspace: null,
  activeTab: 'gates',
  selectedTrainId: 'TRAIN-2026.12.03-A',
  whatIfInput: {},
  whatIfResult: null,
  blastDepth: 2,
  selectedNodeId: null,
  mcpTool: 'evaluate-release-train',
  mcpResult: null,
  controlAction: 'hold_migration',
  actorId: 'usr-cap-elena',
  rationale:
    'Verified release train gates, Teamwork Graph downstream impact, and deterministic rollback target SHA.',
  postJiraComment: false,
  controlFeedback: null,
  tamperDrillActive: false,
  tamperedLedger: null,
  exportFormat: null,
  exportText: ''
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type IconName =
  | 'shield'
  | 'database'
  | 'activity'
  | 'clock'
  | 'lock'
  | 'git'
  | 'terminal'
  | 'network'
  | 'check'
  | 'alert'
  | 'file'
  | 'rotate';

function iconSvg(name: IconName): string {
  const paths: Record<IconName, string> = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    git: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M6 9v6a3 3 0 0 0 3 3h6"/>',
    terminal: '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
    network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'
  };
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

function statusBadgeClass(status: GateStatus): string {
  if (status === 'PASS') return 'badge-pass';
  if (status === 'WARN') return 'badge-warn';
  return 'badge-fail';
}

function statusFillClass(status: GateStatus): string {
  if (status === 'PASS') return 'pass';
  if (status === 'WARN') return 'warn';
  return 'fail';
}

function verdictBadgeClass(verdict: ReleaseVerdict): string {
  if (verdict === 'READY_TO_ADVANCE') return 'badge-pass';
  if (verdict === 'CANARY_HOLD_REVIEW') return 'badge-warn';
  return 'badge-fail';
}

function verdictLabel(verdict: ReleaseVerdict): string {
  if (verdict === 'READY_TO_ADVANCE') return 'Ready to advance';
  if (verdict === 'CANARY_HOLD_REVIEW') return 'Canary hold review';
  return 'Blocked — hold migration';
}

function getActiveBundle(): {
  train: ReleaseTrainRecord;
  evaluation: ReleaseEvaluation;
  ledger: RollbackReceiptEntry[];
} {
  const ws = state.workspace!;
  const train = ws.trains.find((t) => t.trainId === state.selectedTrainId) ?? ws.trains[0];
  const evaluation = ws.evaluations[train.trainId];
  const ledger = ws.receipts[train.trainId] ?? [];
  return { train, evaluation, ledger };
}

function nodeColor(status: GateStatus): { fill: string; stroke: string; text: string } {
  if (status === 'PASS') return { fill: '#ECFDF5', stroke: '#15803D', text: '#14532D' };
  if (status === 'WARN') return { fill: '#FFFBEB', stroke: '#B45309', text: '#78350F' };
  return { fill: '#FEF2F2', stroke: '#B91C1C', text: '#7F1D1D' };
}

function renderBlastSvg(train: ReleaseTrainRecord, evaluation: ReleaseEvaluation): string {
  const graph = buildBlastRadiusGraph(train, evaluation, state.blastDepth);
  const nodeMap = new Map<string, BlastGraphNode>();
  for (const n of graph.nodes) nodeMap.set(n.id, n);

  const edgeSvg = graph.edges
    .map((e) => {
      const from = nodeMap.get(e.from);
      const to = nodeMap.get(e.to);
      if (!from || !to) return '';
      const stroke = e.status === 'FAIL' ? '#B91C1C' : e.status === 'WARN' ? '#B45309' : '#94A3B8';
      const midX = Math.round((from.x + to.x) / 2);
      const midY = Math.round((from.y + to.y) / 2) - 6;
      return `
        <path d="M ${from.x + 68} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x - 68} ${to.y}" fill="none" stroke="${stroke}" stroke-width="1.5" />
        <text x="${midX}" y="${midY}" text-anchor="middle" font-size="10" fill="#64748B" font-family="IBM Plex Mono, monospace">${escapeHtml(e.label)}</text>
      `;
    })
    .join('');

  const nodeSvg = graph.nodes
    .map((n) => {
      const c = nodeColor(n.status);
      const selected = state.selectedNodeId === n.id;
      const strokeWidth = selected ? 2.5 : 1.5;
      const label = n.label.length > 20 ? `${n.label.slice(0, 18)}..` : n.label;
      return `
        <g class="graph-node-btn" data-node-id="${escapeHtml(n.id)}" role="button" tabindex="0" style="cursor:pointer;">
          <rect x="${n.x - 68}" y="${n.y - 24}" width="136" height="48" rx="8" fill="${c.fill}" stroke="${selected ? '#0052CC' : c.stroke}" stroke-width="${strokeWidth}" />
          <text x="${n.x}" y="${n.y - 3}" text-anchor="middle" font-size="12" font-weight="600" fill="${c.text}" font-family="IBM Plex Sans, sans-serif">${escapeHtml(label)}</text>
          <text x="${n.x}" y="${n.y + 13}" text-anchor="middle" font-size="10" fill="#475569" font-family="IBM Plex Mono, monospace">${escapeHtml(n.kind)}${n.tier ? ` · ${n.tier}` : ''}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg class="graph-svg" viewBox="0 0 940 300" role="img" aria-label="Teamwork Graph canary blast radius">
      <rect x="0" y="0" width="940" height="300" fill="#F7F8FA" />
      ${edgeSvg}
      ${nodeSvg}
    </svg>
  `;
}

function renderGatesTab(
  train: ReleaseTrainRecord,
  evaluation: ReleaseEvaluation
): string {
  const activeEval = state.whatIfResult ? state.whatIfResult.after : evaluation;
  const simStrategy = state.whatIfInput.migrationStrategy ?? train.schemaMigration.strategy;
  const simBackward =
    state.whatIfInput.backwardDryRunPassed ?? train.schemaMigration.backwardDryRunExitCode === 0;
  const simStage = state.whatIfInput.canaryStagePercent ?? train.canary.stagePercent;
  const simP99Delta = state.whatIfInput.p99LatencyDeltaMs ?? evaluation.p99DeltaMs;
  const simOutsideFreeze =
    state.whatIfInput.outsideFreezeWindow ?? !train.freezePolicy.inFreezeWindow;
  const simQuorum = Boolean(state.whatIfInput.addIndependentQuorumSignoff);

  const gateCards = activeEval.gates
    .map((gate) => {
      const pct = Math.round((gate.score / gate.weight) * 100);
      const iconName: IconName =
        gate.id === 'SCHEMA_MIGRATION_LOCK'
          ? 'database'
          : gate.id === 'CANARY_BLAST_RADIUS'
            ? 'activity'
            : gate.id === 'FREEZE_QUORUM_GUARD'
              ? 'clock'
              : 'lock';

      const extraBlock =
        gate.id === 'SCHEMA_MIGRATION_LOCK'
          ? `<pre class="code-block">${escapeHtml(
              state.whatIfResult && state.whatIfInput.migrationStrategy === 'ZERO_DOWNTIME_EXPAND_CONTRACT'
                ? 'ALTER TABLE checkout_orders ADD COLUMN payment_token_v2 VARCHAR(128) NULL; -- expand-contract'
                : train.schemaMigration.ddlPreview
            )}</pre>`
          : gate.id === 'CANARY_BLAST_RADIUS'
            ? `<div class="mono" style="color:var(--ink-secondary)">Flag ${escapeHtml(train.canary.flagKey)} · Baseline ${train.canary.baselineP99Ms}ms -> Canary +${activeEval.p99DeltaMs}ms · Burn ${train.canary.errorBudgetBurnPctPerHr}%/hr</div>`
            : gate.id === 'FREEZE_QUORUM_GUARD'
              ? `<div class="mono" style="color:var(--ink-secondary)">Window: ${escapeHtml(train.freezePolicy.activeFreezeWindow ?? 'Clear UTC window')} · Approvers: ${activeEval.independentApproverCount}/2</div>`
              : `<div class="mono" style="color:var(--ink-secondary)">Rollback SHA ${escapeHtml(train.previousGoodSha)} · Kill switch ${train.canary.instantKillSwitchVerified ? 'verified' : 'unverified'}</div>`;

      return `
        <div class="gate-card">
          <div class="gate-top">
            <span class="gate-name">${iconSvg(iconName)} ${escapeHtml(gate.title)}</span>
            <span class="pill ${statusBadgeClass(gate.status)} tabular">${gate.status} ${gate.score}/${gate.weight}</span>
          </div>
          <div class="gate-score-bar">
            <div class="gate-score-fill ${statusFillClass(gate.status)}" style="width:${pct}%"></div>
          </div>
          <div style="font-size:13px;font-weight:500;color:var(--ink-primary)">${escapeHtml(gate.summary)}</div>
          ${extraBlock}
          <ul class="findings-list">
            ${gate.findings.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
          </ul>
          <div class="remediation-note">${escapeHtml(gate.remediation)}</div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="workspace-grid">
      <div class="panel-stack">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">4 Hard Release Train Gates</h2>
              <p class="card-subtitle">${state.whatIfResult ? 'Showing simulated What-If gate evaluation (storage unchanged)' : 'Deterministic live evaluation across schema lock, canary blast, freeze quorum, and rollback receipt'}</p>
            </div>
            <span class="pill ${verdictBadgeClass(activeEval.verdict)}">${escapeHtml(verdictLabel(activeEval.verdict))}</span>
          </div>
          <div class="gates-grid">${gateCards}</div>
        </div>
      </div>

      <div class="panel-stack">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">What-If Gate Evaluator</h2>
              <p class="card-subtitle">Test migration contract, canary throttle, UTC slot, and quorum before deploying</p>
            </div>
            <button type="button" class="btn" id="btn-reset-whatif">${iconSvg('rotate')} Reset</button>
          </div>

          <div class="sim-compare-strip">
            <div class="sim-metric">
              <span class="sim-metric-label">Readiness</span>
              <span class="sim-metric-val tabular">${evaluation.readinessScore} -> ${activeEval.readinessScore}</span>
            </div>
            <div class="sim-metric">
              <span class="sim-metric-label">Blast radius</span>
              <span class="sim-metric-val tabular">${evaluation.blastRadiusScore} -> ${activeEval.blastRadiusScore}</span>
            </div>
            <div class="sim-metric">
              <span class="sim-metric-label">Recommended MCP</span>
              <span class="sim-metric-val mono" style="font-size:13px">${escapeHtml(activeEval.recommendedControl)}</span>
            </div>
          </div>

          <div class="form-grid" style="margin-top:14px">
            <div class="field-group">
              <label class="field-label" for="sim-strategy">Schema migration strategy</label>
              <select class="select-field" id="sim-strategy">
                <option value="DROP_COLUMN" ${simStrategy === 'DROP_COLUMN' ? 'selected' : ''}>DROP_COLUMN (destructive)</option>
                <option value="LOCK_TABLE_ALTER" ${simStrategy === 'LOCK_TABLE_ALTER' ? 'selected' : ''}>LOCK_TABLE_ALTER (blocking)</option>
                <option value="ADDITIVE_ONLY" ${simStrategy === 'ADDITIVE_ONLY' ? 'selected' : ''}>ADDITIVE_ONLY</option>
                <option value="ZERO_DOWNTIME_EXPAND_CONTRACT" ${simStrategy === 'ZERO_DOWNTIME_EXPAND_CONTRACT' ? 'selected' : ''}>ZERO_DOWNTIME_EXPAND_CONTRACT</option>
              </select>
            </div>

            <label class="toggle-row">
              <span style="font-size:13px;font-weight:500">Backward rollback dry-run exits 0</span>
              <input type="checkbox" id="sim-backward" ${simBackward ? 'checked' : ''} />
            </label>

            <div class="field-group">
              <label class="field-label" for="sim-canary-pct">
                <span>Progressive canary ring</span>
                <span class="mono tabular">${simStage}%</span>
              </label>
              <input class="range-input" type="range" id="sim-canary-pct" min="5" max="100" step="5" value="${simStage}" />
            </div>

            <div class="field-group">
              <label class="field-label" for="sim-p99">
                <span>Canary p99 latency delta</span>
                <span class="mono tabular">+${simP99Delta} ms</span>
              </label>
              <input class="range-input" type="range" id="sim-p99" min="0" max="80" step="2" value="${Math.round(simP99Delta)}" />
            </div>

            <label class="toggle-row">
              <span style="font-size:13px;font-weight:500">Shift slot outside UTC freeze window</span>
              <input type="checkbox" id="sim-freeze" ${simOutsideFreeze ? 'checked' : ''} />
            </label>

            <label class="toggle-row">
              <span style="font-size:13px;font-weight:500">Add independent Release Captain + On-Call quorum</span>
              <input type="checkbox" id="sim-quorum" ${simQuorum ? 'checked' : ''} />
            </label>

            <div class="btn-row" style="margin-top:4px">
              <button type="button" class="btn btn-primary" id="btn-apply-safe-remediation">
                ${iconSvg('check')} Apply expand-contract safe remediation
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderBlastTab(train: ReleaseTrainRecord, evaluation: ReleaseEvaluation): string {
  const graph = buildBlastRadiusGraph(train, evaluation, state.blastDepth);
  const selectedNode =
    graph.nodes.find((n) => n.id === state.selectedNodeId) ??
    graph.nodes.find((n) => n.kind === 'service') ??
    graph.nodes[0];

  return `
    <div class="panel-stack" style="margin-top:16px">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Teamwork Graph Canary Blast-Radius Topology</h2>
            <p class="card-subtitle">Root ${escapeHtml(train.serviceGraphNodeId)} · ${graph.tier0ImpactCount} Tier-0 dependent(s) · ${graph.affectedTeams.length} consumer team(s)</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn ${state.blastDepth === 1 ? 'btn-primary' : ''}" id="btn-depth-1">Depth 1</button>
            <button type="button" class="btn ${state.blastDepth === 2 ? 'btn-primary' : ''}" id="btn-depth-2">Depth 2 (with teams)</button>
          </div>
        </div>
        <div class="graph-wrap">${renderBlastSvg(train, evaluation)}</div>
      </div>

      <div class="two-col-equal" style="margin-top:0">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Downstream Service Fan-Out</h3>
              <p class="card-subtitle">Coupling mode and RPM share pulled from Teamwork Graph edges</p>
            </div>
            <span class="pill pill-accent tabular">Blast ${evaluation.blastRadiusScore}/100</span>
          </div>
          <div class="table-wrap">
          <table class="dependents-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Team</th>
                <th>Tier</th>
                <th>Coupling</th>
                <th style="text-align:right">RPM share</th>
              </tr>
            </thead>
            <tbody>
              ${train.downstreamDependents
                .map(
                  (d) => `
                  <tr>
                    <td><span style="font-weight:500">${escapeHtml(d.serviceName)}</span><br><span class="mono" style="color:var(--ink-muted)">${escapeHtml(d.graphNodeId)}</span></td>
                    <td>${escapeHtml(d.teamName)}</td>
                    <td><span class="pill pill-neutral mono">${escapeHtml(d.tier)}</span></td>
                    <td class="mono">${escapeHtml(d.coupling)}</td>
                    <td class="mono tabular" style="text-align:right">${d.rpmSharePct}%</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Selected Graph Node Inspector</h3>
              <p class="card-subtitle">Click any node in the SVG topology to inspect URN and status</p>
            </div>
            <span class="pill ${statusBadgeClass(selectedNode.status)}">${selectedNode.status}</span>
          </div>
          <div class="form-grid">
            <div>
              <div class="kpi-label">Node label</div>
              <div style="font-size:15px;font-weight:600">${escapeHtml(selectedNode.label)}</div>
            </div>
            <div>
              <div class="kpi-label">Teamwork Graph URN / ID</div>
              <div class="mono">${escapeHtml(selectedNode.id)}</div>
            </div>
            <div>
              <div class="kpi-label">Node telemetry</div>
              <div style="font-size:13px;color:var(--ink-secondary)">${escapeHtml(selectedNode.meta)}</div>
            </div>
            <div>
              <div class="kpi-label">Confluence links</div>
              <div class="mono" style="color:var(--ink-secondary)">${escapeHtml(train.confluenceAdrPageId)} · ${escapeHtml(train.confluenceRunbookPageId)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderRovoTab(
  train: ReleaseTrainRecord,
  evaluation: ReleaseEvaluation,
  ledger: RollbackReceiptEntry[]
): string {
  const effectiveLedger =
    state.tamperDrillActive && state.tamperedLedger ? state.tamperedLedger : ledger;
  const verification = verifyReceiptChain(effectiveLedger);

  const actorOptions = [train.releaseCaptain, train.onCallOwner, train.author];

  return `
    <div class="two-col-equal">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Rovo Agent &amp; MCP Tool Dispatcher</h2>
            <p class="card-subtitle">Simulate Forge Rovo MCP tool calls with 5-step grounded reasoning traces</p>
          </div>
          <span class="pill pill-accent mono">rovo:mcp</span>
        </div>

        <div class="form-grid">
          <div class="btn-row">
            <button type="button" class="btn" data-rovo-preset="evaluate">Evaluate train gates</button>
            <button type="button" class="btn" data-rovo-preset="whatif">Simulate expand-contract</button>
            <button type="button" class="btn" data-rovo-preset="blast">Inspect Teamwork Graph blast</button>
          </div>

          <div class="field-group">
            <label class="field-label" for="mcp-tool-select">MCP action module</label>
            <select class="select-field" id="mcp-tool-select">
              <option value="evaluate-release-train" ${state.mcpTool === 'evaluate-release-train' ? 'selected' : ''}>evaluate-release-train</option>
              <option value="simulate-release-whatif" ${state.mcpTool === 'simulate-release-whatif' ? 'selected' : ''}>simulate-release-whatif</option>
              <option value="inspect-blast-radius" ${state.mcpTool === 'inspect-blast-radius' ? 'selected' : ''}>inspect-blast-radius</option>
              <option value="dispatch-release-control" ${state.mcpTool === 'dispatch-release-control' ? 'selected' : ''}>dispatch-release-control</option>
            </select>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-run-mcp">
              ${iconSvg('terminal')} Execute Rovo MCP tool
            </button>
          </div>

          ${
            state.mcpResult
              ? `
            <div class="alert-banner ${state.mcpResult.ok ? 'alert-pass' : 'alert-fail'}">
              ${escapeHtml(state.mcpResult.summary)}
            </div>
            <div>
              <div class="kpi-label" style="margin-bottom:6px">5-step grounded reasoning trace</div>
              <ol class="trace-list">
                ${state.mcpResult.reasoningTrace.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
              </ol>
            </div>
            <div>
              <div class="kpi-label" style="margin-bottom:4px">Citations</div>
              <div class="mono" style="color:var(--ink-secondary)">
                Jira: ${escapeHtml(state.mcpResult.citations.jiraKeys.join(', '))}<br>
                Confluence: ${escapeHtml(state.mcpResult.citations.confluenceIds.join(', '))}<br>
                Graph: ${escapeHtml(state.mcpResult.citations.teamworkGraphNodes.join(', '))}
              </div>
            </div>
          `
              : `<div class="remediation-note">Run any Rovo MCP tool above to inspect live deterministic output and graph citations.</div>`
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Deterministic Rollback Receipt Ledger</h2>
            <p class="card-subtitle">FIPS 180-4 SHA-256 hash-chained receipts with separation-of-duties guard</p>
          </div>
          <span class="pill ${verification.valid ? 'badge-pass' : 'badge-fail'}">${verification.valid ? 'Chain intact' : `Tamper at #${verification.brokenAtSeq}`}</span>
        </div>

        <div class="form-grid">
          <div class="field-group">
            <label class="field-label" for="control-action-select">MCP control command</label>
            <select class="select-field" id="control-action-select">
              <option value="hold_migration" ${state.controlAction === 'hold_migration' ? 'selected' : ''}>hold_migration</option>
              <option value="approve_canary" ${state.controlAction === 'approve_canary' ? 'selected' : ''}>approve_canary</option>
              <option value="generate_postrelease_check" ${state.controlAction === 'generate_postrelease_check' ? 'selected' : ''}>generate_postrelease_check</option>
            </select>
          </div>

          <div class="field-group">
            <label class="field-label" for="actor-select">Operator (author blocked on approve_canary)</label>
            <select class="select-field" id="actor-select">
              ${actorOptions
                .map(
                  (a) =>
                    `<option value="${escapeHtml(a.accountId)}" ${state.actorId === a.accountId ? 'selected' : ''}>${escapeHtml(a.displayName)} — ${escapeHtml(a.role)}</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="field-group">
            <label class="field-label" for="control-rationale">Control rationale</label>
            <textarea class="textarea-field" id="control-rationale">${escapeHtml(state.rationale)}</textarea>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-submit-control">${iconSvg('lock')} Record SHA-256 receipt</button>
            <button type="button" class="btn ${state.tamperDrillActive ? 'btn-danger' : ''}" id="btn-tamper-drill">
              ${iconSvg('alert')} ${state.tamperDrillActive ? 'Restore valid chain' : 'Tamper detection drill'}
            </button>
          </div>

          ${
            state.controlFeedback
              ? `<div class="alert-banner ${state.controlFeedback.ok ? 'alert-pass' : 'alert-fail'}">${escapeHtml(state.controlFeedback.text)}</div>`
              : ''
          }

          <div class="panel-stack" style="gap:8px">
            ${
              effectiveLedger.length === 0
                ? `<div class="remediation-note">No receipts recorded yet for ${escapeHtml(train.trainId)} (${escapeHtml(evaluation.verdict)}).</div>`
                : effectiveLedger
                    .map(
                      (entry) => `
                  <div class="receipt-item">
                    <div class="receipt-head">
                      <span class="mono" style="font-weight:600">#${entry.seq} · ${escapeHtml(entry.controlAction)}</span>
                      <span class="pill ${verdictBadgeClass(entry.verdict)}">${escapeHtml(entry.verdict)}</span>
                    </div>
                    <div style="font-size:12px;color:var(--ink-secondary)">${escapeHtml(entry.rationale)}</div>
                    <div class="mono" style="font-size:11px;color:var(--ink-muted)">
                      Operator: ${escapeHtml(entry.actorName)} · Target SHA ${escapeHtml(entry.rollbackTargetSha)} · Hash ${escapeHtml(entry.hash.slice(0, 18))}...
                    </div>
                  </div>
                `
                    )
                    .join('')
            }
          </div>

          <div class="btn-row" style="border-top:1px solid var(--border);padding-top:12px">
            <button type="button" class="btn" id="btn-export-md">${iconSvg('file')} Export Markdown brief</button>
            <button type="button" class="btn" id="btn-export-adf">${iconSvg('file')} Export Jira ADF v1 JSON</button>
          </div>

          ${
            state.exportFormat
              ? `<pre class="code-block" style="max-height:180px">${escapeHtml(state.exportText)}</pre>`
              : ''
          }
        </div>
      </div>
    </div>
  `;
}

function render() {
  const root = document.getElementById('app');
  if (!root || !state.workspace) return;

  const { train, evaluation, ledger } = getActiveBundle();
  const activeEval = state.whatIfResult ? state.whatIfResult.after : evaluation;
  const dotClass =
    activeEval.verdict === 'BLOCKED_HOLD_MIGRATION'
      ? 'blocked'
      : activeEval.verdict === 'CANARY_HOLD_REVIEW'
        ? 'warn'
        : '';

  root.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand-group">
          <div class="brand-mark">${iconSvg('shield')}</div>
          <div>
            <div class="brand-title-row">
              <h1 class="brand-title">ReleaseGate Rovo</h1>
              <span class="pill pill-neutral"><span class="live-dot ${dotClass}"></span> ${state.workspace.mode === 'forge-live' ? 'Forge Live' : 'Standalone Sandbox'}</span>
              <span class="pill pill-accent mono">${escapeHtml(train.jiraIssueKey)}</span>
            </div>
            <p class="brand-subtitle">Monorepo release train gate, zero-downtime schema lock, and Teamwork Graph canary blast control</p>
          </div>
        </div>
        <div class="header-controls">
          <select class="train-select" id="train-selector" aria-label="Select release train">
            ${state.workspace.trains
              .map(
                (t) =>
                  `<option value="${escapeHtml(t.trainId)}" ${t.trainId === train.trainId ? 'selected' : ''}>${escapeHtml(t.trainId)} · ${escapeHtml(t.jiraIssueKey)} (${escapeHtml(t.serviceId)})</option>`
              )
              .join('')}
          </select>
        </div>
      </header>

      <section class="kpi-strip" aria-label="Release train telemetry">
        <div class="kpi-card">
          <span class="kpi-label">Readiness score</span>
          <div class="kpi-value-row">
            <span class="kpi-value tabular">${activeEval.readinessScore}/100</span>
            <span class="pill ${verdictBadgeClass(activeEval.verdict)}">${escapeHtml(verdictLabel(activeEval.verdict))}</span>
          </div>
          <span class="kpi-meta">${activeEval.gates.filter((g) => g.status === 'PASS').length}/4 hard gates passing</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Canary blast radius</span>
          <div class="kpi-value-row">
            <span class="kpi-value tabular">${activeEval.blastRadiusScore}/100</span>
            <span class="pill pill-neutral mono tabular">${train.canary.stagePercent}% ring</span>
          </div>
          <span class="kpi-meta">+${activeEval.p99DeltaMs}ms p99 · ${train.downstreamDependents.length} downstream services</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Schema migration lock</span>
          <div class="kpi-value-row">
            <span class="kpi-value mono" style="font-size:15px">${escapeHtml(activeEval.gates[0].status === 'PASS' ? 'EXPAND_CONTRACT' : train.schemaMigration.strategy)}</span>
            <span class="pill ${statusBadgeClass(activeEval.gates[0].status)}">Exit ${train.schemaMigration.backwardDryRunExitCode}</span>
          </div>
          <span class="kpi-meta">${escapeHtml(train.schemaMigration.migrationId)}</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Freeze &amp; quorum guard</span>
          <div class="kpi-value-row">
            <span class="kpi-value tabular">${activeEval.independentApproverCount}/2</span>
            <span class="pill ${statusBadgeClass(activeEval.gates[2].status)}">${activeEval.gates[2].status}</span>
          </div>
          <span class="kpi-meta">${train.freezePolicy.inFreezeWindow ? 'Inside UTC freeze window' : 'Outside UTC freeze window'}</span>
        </div>
      </section>

      <section class="train-context-bar">
        <div class="train-context-main">
          <div class="train-context-title">${escapeHtml(train.title)}</div>
          <div class="train-context-sub">
            <span class="mono">${escapeHtml(train.repoName)}@${escapeHtml(train.commitSha)}</span>
            <span>·</span>
            <span>Author: ${escapeHtml(train.author.displayName)}</span>
            <span>·</span>
            <span>Captain: ${escapeHtml(train.releaseCaptain.displayName)}</span>
            <span>·</span>
            <span class="mono">${escapeHtml(train.serviceGraphNodeId)}</span>
          </div>
        </div>
        <span class="pill pill-neutral mono">Recommended MCP: ${escapeHtml(activeEval.recommendedControl)}</span>
      </section>

      <nav class="tabs-bar" aria-label="Control room sections">
        <button type="button" class="tab-btn ${state.activeTab === 'gates' ? 'active' : ''}" data-tab="gates">
          ${iconSvg('database')} Gates &amp; What-If Simulator
        </button>
        <button type="button" class="tab-btn ${state.activeTab === 'blast' ? 'active' : ''}" data-tab="blast">
          ${iconSvg('network')} Teamwork Graph Blast
        </button>
        <button type="button" class="tab-btn ${state.activeTab === 'rovo' ? 'active' : ''}" data-tab="rovo">
          ${iconSvg('terminal')} Rovo MCP &amp; Rollback Ledger
        </button>
      </nav>

      <main>
        ${
          state.activeTab === 'gates'
            ? renderGatesTab(train, evaluation)
            : state.activeTab === 'blast'
              ? renderBlastTab(train, evaluation)
              : renderRovoTab(train, evaluation, ledger)
        }
      </main>
    </div>
  `;

  bindEvents(train);
}

async function refreshWhatIf(train: ReleaseTrainRecord) {
  state.whatIfResult = await runWhatIfSimulation(train.trainId, state.whatIfInput);
  render();
}

function bindEvents(train: ReleaseTrainRecord) {
  document.getElementById('train-selector')?.addEventListener('change', async (e) => {
    const target = e.target as HTMLSelectElement;
    state.selectedTrainId = target.value;
    state.whatIfInput = {};
    state.whatIfResult = null;
    state.selectedNodeId = null;
    state.mcpResult = null;
    state.controlFeedback = null;
    state.tamperDrillActive = false;
    state.tamperedLedger = null;
    state.exportFormat = null;
    state.workspace = await fetchWorkspaceState(state.selectedTrainId);
    render();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = (btn.dataset.tab as TabKey) ?? 'gates';
      render();
    });
  });

  document.getElementById('sim-strategy')?.addEventListener('change', async (e) => {
    state.whatIfInput.migrationStrategy = (e.target as HTMLSelectElement).value as MigrationStrategy;
    await refreshWhatIf(train);
  });

  document.getElementById('sim-backward')?.addEventListener('change', async (e) => {
    state.whatIfInput.backwardDryRunPassed = (e.target as HTMLInputElement).checked;
    await refreshWhatIf(train);
  });

  document.getElementById('sim-canary-pct')?.addEventListener('change', async (e) => {
    state.whatIfInput.canaryStagePercent = Number((e.target as HTMLInputElement).value);
    await refreshWhatIf(train);
  });

  document.getElementById('sim-p99')?.addEventListener('change', async (e) => {
    state.whatIfInput.p99LatencyDeltaMs = Number((e.target as HTMLInputElement).value);
    await refreshWhatIf(train);
  });

  document.getElementById('sim-freeze')?.addEventListener('change', async (e) => {
    state.whatIfInput.outsideFreezeWindow = (e.target as HTMLInputElement).checked;
    await refreshWhatIf(train);
  });

  document.getElementById('sim-quorum')?.addEventListener('change', async (e) => {
    state.whatIfInput.addIndependentQuorumSignoff = (e.target as HTMLInputElement).checked;
    await refreshWhatIf(train);
  });

  document.getElementById('btn-apply-safe-remediation')?.addEventListener('click', async () => {
    state.whatIfInput = {
      migrationStrategy: 'ZERO_DOWNTIME_EXPAND_CONTRACT',
      backwardDryRunPassed: true,
      canaryStagePercent: 5,
      p99LatencyDeltaMs: 8,
      errorBudgetBurnPctPerHr: 1.0,
      outsideFreezeWindow: true,
      addIndependentQuorumSignoff: true
    };
    await refreshWhatIf(train);
  });

  document.getElementById('btn-reset-whatif')?.addEventListener('click', () => {
    state.whatIfInput = {};
    state.whatIfResult = null;
    render();
  });

  document.getElementById('btn-depth-1')?.addEventListener('click', () => {
    state.blastDepth = 1;
    render();
  });

  document.getElementById('btn-depth-2')?.addEventListener('click', () => {
    state.blastDepth = 2;
    render();
  });

  document.querySelectorAll<HTMLElement>('[data-node-id]').forEach((el) => {
    el.addEventListener('click', () => {
      state.selectedNodeId = el.dataset.nodeId ?? null;
      render();
    });
  });

  document.getElementById('mcp-tool-select')?.addEventListener('change', (e) => {
    state.mcpTool = (e.target as HTMLSelectElement).value as McpToolName;
  });

  document.querySelectorAll<HTMLButtonElement>('[data-rovo-preset]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const preset = btn.dataset.rovoPreset;
      if (preset === 'evaluate') {
        state.mcpTool = 'evaluate-release-train';
        state.mcpResult = await executeMcpToolCall('evaluate-release-train', {
          trainOrIssueKey: train.trainId
        });
      } else if (preset === 'whatif') {
        state.mcpTool = 'simulate-release-whatif';
        state.mcpResult = await executeMcpToolCall('simulate-release-whatif', {
          trainOrIssueKey: train.trainId,
          migrationStrategy: 'ZERO_DOWNTIME_EXPAND_CONTRACT',
          backwardDryRunPassed: true,
          canaryStagePercent: 5,
          p99LatencyDeltaMs: 8,
          errorBudgetBurnPctPerHr: 1.0,
          outsideFreezeWindow: true,
          addIndependentQuorumSignoff: true
        });
      } else {
        state.mcpTool = 'inspect-blast-radius';
        state.mcpResult = await executeMcpToolCall('inspect-blast-radius', {
          trainOrIssueKey: train.trainId,
          maxDepth: 2
        });
      }
      render();
    });
  });

  document.getElementById('btn-run-mcp')?.addEventListener('click', async () => {
    const args: Record<string, unknown> = { trainOrIssueKey: train.trainId };
    if (state.mcpTool === 'simulate-release-whatif') {
      Object.assign(args, {
        migrationStrategy: 'ZERO_DOWNTIME_EXPAND_CONTRACT',
        backwardDryRunPassed: true,
        canaryStagePercent: 5,
        outsideFreezeWindow: true,
        addIndependentQuorumSignoff: true
      });
    } else if (state.mcpTool === 'inspect-blast-radius') {
      args.maxDepth = state.blastDepth;
    } else if (state.mcpTool === 'dispatch-release-control') {
      const actor =
        [train.releaseCaptain, train.onCallOwner, train.author].find(
          (a) => a.accountId === state.actorId
        ) ?? train.releaseCaptain;
      Object.assign(args, {
        controlAction: state.controlAction,
        actorId: actor.accountId,
        actorName: actor.displayName,
        actorRole: actor.role,
        rationale: state.rationale
      });
    }
    state.mcpResult = await executeMcpToolCall(state.mcpTool, args);
    state.workspace = await fetchWorkspaceState(state.selectedTrainId);
    render();
  });

  document.getElementById('control-action-select')?.addEventListener('change', (e) => {
    state.controlAction = (e.target as HTMLSelectElement).value as McpControlCommand;
  });

  document.getElementById('actor-select')?.addEventListener('change', (e) => {
    state.actorId = (e.target as HTMLSelectElement).value;
  });

  document.getElementById('control-rationale')?.addEventListener('input', (e) => {
    state.rationale = (e.target as HTMLTextAreaElement).value;
  });

  document.getElementById('btn-submit-control')?.addEventListener('click', async () => {
    const actor =
      [train.releaseCaptain, train.onCallOwner, train.author].find(
        (a) => a.accountId === state.actorId
      ) ?? train.releaseCaptain;
    const res = await submitReleaseControl({
      trainOrIssueKey: train.trainId,
      controlAction: state.controlAction,
      actorId: actor.accountId,
      actorName: actor.displayName,
      actorRole: actor.role,
      rationale: state.rationale,
      postJiraComment: state.postJiraComment
    });
    state.controlFeedback = res.ok
      ? {
          ok: true,
          text: `Sealed SHA-256 receipt #${res.ledger.length} (${res.verification.latestHash.slice(0, 14)}...).`
        }
      : { ok: false, text: res.error ?? 'Failed to record receipt.' };
    state.tamperDrillActive = false;
    state.tamperedLedger = null;
    state.workspace = await fetchWorkspaceState(state.selectedTrainId);
    render();
  });

  document.getElementById('btn-tamper-drill')?.addEventListener('click', () => {
    if (state.tamperDrillActive) {
      state.tamperDrillActive = false;
      state.tamperedLedger = null;
    } else {
      const ledger = state.workspace?.receipts[train.trainId] ?? [];
      state.tamperedLedger = tamperReceiptForDrill(ledger);
      state.tamperDrillActive = true;
    }
    render();
  });

  document.getElementById('btn-export-md')?.addEventListener('click', async () => {
    const brief = await generateReleaseBrief(train.trainId);
    state.exportFormat = 'markdown';
    state.exportText = brief.markdown;
    render();
  });

  document.getElementById('btn-export-adf')?.addEventListener('click', async () => {
    const brief = await generateReleaseBrief(train.trainId);
    state.exportFormat = 'adf';
    state.exportText = JSON.stringify(brief.adf, null, 2);
    render();
  });
}

async function init() {
  state.workspace = await fetchWorkspaceState(state.selectedTrainId);
  render();
}

void init();
