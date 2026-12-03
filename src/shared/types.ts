export type GateId =
  | 'SCHEMA_MIGRATION_LOCK'
  | 'CANARY_BLAST_RADIUS'
  | 'FREEZE_QUORUM_GUARD'
  | 'ROLLBACK_RECEIPT_MCP';

export type GateStatus = 'PASS' | 'WARN' | 'FAIL';

export type ReleaseVerdict =
  | 'READY_TO_ADVANCE'
  | 'CANARY_HOLD_REVIEW'
  | 'BLOCKED_HOLD_MIGRATION';

export type MigrationStrategy =
  | 'ZERO_DOWNTIME_EXPAND_CONTRACT'
  | 'ADDITIVE_ONLY'
  | 'DROP_COLUMN'
  | 'LOCK_TABLE_ALTER';

export type McpControlCommand =
  | 'approve_canary'
  | 'hold_migration'
  | 'generate_postrelease_check';

export type McpToolName =
  | 'evaluate-release-train'
  | 'simulate-release-whatif'
  | 'inspect-blast-radius'
  | 'dispatch-release-control';

export interface GraphPerson {
  accountId: string;
  displayName: string;
  role: string;
  graphNodeId: string;
}

export interface DownstreamDependent {
  serviceId: string;
  serviceName: string;
  teamName: string;
  graphNodeId: string;
  teamGraphNodeId: string;
  tier: 'TIER_0' | 'TIER_1' | 'TIER_2';
  rpmSharePct: number;
  coupling: 'SYNC_RPC' | 'ASYNC_EVENT' | 'SHARED_DB';
}

export interface SchemaMigrationSpec {
  migrationId: string;
  strategy: MigrationStrategy;
  ddlPreview: string;
  forwardDryRunExitCode: number;
  backwardDryRunExitCode: number;
  dualReadWindowHours: number;
  affectedTables: string[];
}

export interface CanaryTelemetrySpec {
  flagKey: string;
  stagePercent: number;
  baselineP99Ms: number;
  canaryP99Ms: number;
  errorBudgetBurnPctPerHr: number;
  errorRatePct: number;
  instantKillSwitchVerified: boolean;
}

export interface QuorumApproval {
  accountId: string;
  displayName: string;
  role: string;
  graphNodeId: string;
  approvedAtUtc: string;
}

export interface FreezePolicySpec {
  evaluatedAtUtc: string;
  activeFreezeWindow: string | null;
  inFreezeWindow: boolean;
  peakTrafficLoadPct: number;
  quorumApprovals: QuorumApproval[];
}

export interface ReleaseTrainRecord {
  trainId: string;
  jiraIssueKey: string;
  projectKey: string;
  repoName: string;
  commitSha: string;
  previousGoodSha: string;
  title: string;
  environment: string;
  serviceId: string;
  serviceGraphNodeId: string;
  teamGraphNodeId: string;
  author: GraphPerson;
  releaseCaptain: GraphPerson;
  onCallOwner: GraphPerson;
  schemaMigration: SchemaMigrationSpec;
  canary: CanaryTelemetrySpec;
  downstreamDependents: DownstreamDependent[];
  freezePolicy: FreezePolicySpec;
  confluenceAdrPageId: string;
  confluenceRunbookPageId: string;
}

export interface GateCheckResult {
  id: GateId;
  title: string;
  weight: number;
  score: number;
  status: GateStatus;
  summary: string;
  findings: string[];
  remediation: string;
}

export interface ReleaseEvaluation {
  trainId: string;
  jiraIssueKey: string;
  readinessScore: number;
  blastRadiusScore: number;
  p99DeltaMs: number;
  verdict: ReleaseVerdict;
  recommendedControl: McpControlCommand;
  hardBlockers: string[];
  authorSoloApprovalBlocked: boolean;
  independentApproverCount: number;
  gates: GateCheckResult[];
}

export interface BlastGraphNode {
  id: string;
  label: string;
  kind: 'train' | 'service' | 'dependent' | 'team' | 'flag';
  tier?: 'TIER_0' | 'TIER_1' | 'TIER_2';
  status: GateStatus;
  x: number;
  y: number;
  meta: string;
}

export interface BlastGraphEdge {
  from: string;
  to: string;
  label: string;
  status: GateStatus;
}

export interface BlastRadiusAnalysis {
  trainId: string;
  rootServiceGraphId: string;
  blastRadiusScore: number;
  tier0ImpactCount: number;
  affectedTeams: string[];
  nodes: BlastGraphNode[];
  edges: BlastGraphEdge[];
}

export interface RollbackReceiptEntry {
  seq: number;
  trainId: string;
  jiraIssueKey: string;
  controlAction: McpControlCommand;
  verdict: ReleaseVerdict;
  readinessScore: number;
  rollbackTargetSha: string;
  flagKey: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  rationale: string;
  recordedAtUtc: string;
  prevHash: string;
  hash: string;
}

export interface LedgerVerificationResult {
  valid: boolean;
  entryCount: number;
  brokenAtSeq: number | null;
  reason: string;
  latestHash: string;
}

export interface WhatIfReleaseInput {
  migrationStrategy?: MigrationStrategy;
  backwardDryRunPassed?: boolean;
  canaryStagePercent?: number;
  p99LatencyDeltaMs?: number;
  errorBudgetBurnPctPerHr?: number;
  outsideFreezeWindow?: boolean;
  addIndependentQuorumSignoff?: boolean;
}

export interface WhatIfSimulationResult {
  trainId: string;
  appliedActions: string[];
  before: ReleaseEvaluation;
  after: ReleaseEvaluation;
  scoreDelta: number;
  blastDelta: number;
  recommendations: string[];
}

export interface McpToolExecutionResult {
  ok: boolean;
  tool: McpToolName;
  summary: string;
  reasoningTrace: string[];
  citations: {
    jiraKeys: string[];
    confluenceIds: string[];
    teamworkGraphNodes: string[];
  };
  data: Record<string, unknown>;
  error?: string;
}

export interface WorkspaceState {
  mode: 'forge-live' | 'standalone-demo';
  activeTrainId: string;
  activeIssueKey: string | null;
  activeProjectKey: string | null;
  trains: ReleaseTrainRecord[];
  evaluations: Record<string, ReleaseEvaluation>;
  blastGraphs: Record<string, BlastRadiusAnalysis>;
  receipts: Record<string, RollbackReceiptEntry[]>;
  ledgerVerifications: Record<string, LedgerVerificationResult>;
}
