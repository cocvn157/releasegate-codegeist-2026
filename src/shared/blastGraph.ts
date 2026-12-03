import type {
  BlastGraphEdge,
  BlastGraphNode,
  BlastRadiusAnalysis,
  GateStatus,
  ReleaseEvaluation,
  ReleaseTrainRecord
} from './types';

function gateStatusForId(evaluation: ReleaseEvaluation, id: string): GateStatus {
  return evaluation.gates.find((g) => g.id === id)?.status ?? 'WARN';
}

export function buildBlastRadiusGraph(
  train: ReleaseTrainRecord,
  evaluation: ReleaseEvaluation,
  maxDepth = 2
): BlastRadiusAnalysis {
  const depth = maxDepth === 1 ? 1 : 2;
  const schemaStatus = gateStatusForId(evaluation, 'SCHEMA_MIGRATION_LOCK');
  const canaryStatus = gateStatusForId(evaluation, 'CANARY_BLAST_RADIUS');
  const freezeStatus = gateStatusForId(evaluation, 'FREEZE_QUORUM_GUARD');

  const nodes: BlastGraphNode[] = [];
  const edges: BlastGraphEdge[] = [];

  // Column 1 (x=110): Release Train & Feature Flag
  nodes.push({
    id: train.trainId,
    label: train.trainId,
    kind: 'train',
    status: schemaStatus,
    x: 110,
    y: 88,
    meta: `${train.jiraIssueKey} · ${train.schemaMigration.strategy}`
  });

  nodes.push({
    id: train.canary.flagKey,
    label: train.canary.flagKey,
    kind: 'flag',
    status: canaryStatus,
    x: 110,
    y: 212,
    meta: `${train.canary.stagePercent}% ring · +${evaluation.p99DeltaMs}ms p99`
  });

  // Column 2 (x=360): Root Service
  nodes.push({
    id: train.serviceGraphNodeId,
    label: train.serviceId,
    kind: 'service',
    status: evaluation.verdict === 'READY_TO_ADVANCE' ? 'PASS' : canaryStatus,
    x: 360,
    y: 150,
    meta: `${train.environment} · ${train.teamGraphNodeId}`
  });

  edges.push({
    from: train.trainId,
    to: train.serviceGraphNodeId,
    label: schemaStatus === 'FAIL' ? 'DDL BLOCK' : 'deploy',
    status: schemaStatus
  });

  edges.push({
    from: train.canary.flagKey,
    to: train.serviceGraphNodeId,
    label: `${train.canary.stagePercent}% canary`,
    status: canaryStatus
  });

  // Column 3 (x=620): Downstream Dependents
  const dependents = train.downstreamDependents;
  const depCount = dependents.length;
  const teamBuckets = new Map<string, { teamName: string; teamGraphNodeId: string; worstStatus: GateStatus }>();

  dependents.forEach((dep, idx) => {
    const y = depCount === 1 ? 150 : 62 + Math.round((idx * 176) / Math.max(1, depCount - 1));
    const depStatus: GateStatus =
      dep.tier === 'TIER_0' && evaluation.blastRadiusScore >= 65
        ? 'FAIL'
        : dep.coupling === 'SHARED_DB' && schemaStatus === 'FAIL'
          ? 'FAIL'
          : dep.tier === 'TIER_0' && evaluation.blastRadiusScore >= 38
            ? 'WARN'
            : 'PASS';

    nodes.push({
      id: dep.graphNodeId,
      label: dep.serviceName,
      kind: 'dependent',
      tier: dep.tier,
      status: depStatus,
      x: 620,
      y,
      meta: `${dep.tier} · ${dep.coupling} · ${dep.rpmSharePct}% RPM`
    });

    edges.push({
      from: train.serviceGraphNodeId,
      to: dep.graphNodeId,
      label: `${dep.coupling} (${dep.rpmSharePct}%)`,
      status: depStatus
    });

    const existingTeam = teamBuckets.get(dep.teamGraphNodeId);
    const rank = (s: GateStatus) => (s === 'FAIL' ? 2 : s === 'WARN' ? 1 : 0);
    if (!existingTeam || rank(depStatus) > rank(existingTeam.worstStatus)) {
      teamBuckets.set(dep.teamGraphNodeId, {
        teamName: dep.teamName,
        teamGraphNodeId: dep.teamGraphNodeId,
        worstStatus: depStatus
      });
    }
  });

  // Column 4 (x=830): Consumer Teams (when maxDepth === 2)
  if (depth === 2) {
    const teams = Array.from(teamBuckets.values());
    teams.forEach((team, idx) => {
      const y = teams.length === 1 ? 150 : 72 + Math.round((idx * 156) / Math.max(1, teams.length - 1));
      const teamStatus: GateStatus = freezeStatus === 'FAIL' && team.worstStatus === 'FAIL' ? 'FAIL' : team.worstStatus;
      nodes.push({
        id: team.teamGraphNodeId,
        label: team.teamName,
        kind: 'team',
        status: teamStatus,
        x: 830,
        y,
        meta: `${team.teamGraphNodeId}`
      });

      for (const dep of dependents) {
        if (dep.teamGraphNodeId === team.teamGraphNodeId) {
          edges.push({
            from: dep.graphNodeId,
            to: team.teamGraphNodeId,
            label: 'owns',
            status: teamStatus
          });
        }
      }
    });
  }

  const tier0ImpactCount = dependents.filter((d) => d.tier === 'TIER_0').length;
  const affectedTeams = Array.from(teamBuckets.values()).map((t) => t.teamName);

  return {
    trainId: train.trainId,
    rootServiceGraphId: train.serviceGraphNodeId,
    blastRadiusScore: evaluation.blastRadiusScore,
    tier0ImpactCount,
    affectedTeams,
    nodes,
    edges
  };
}
