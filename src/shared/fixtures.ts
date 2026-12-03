import type { ReleaseTrainRecord } from './types';

export const SEED_TRAINS: ReleaseTrainRecord[] = [
  {
    trainId: 'TRAIN-2026.12.03-A',
    jiraIssueKey: 'REL-804',
    projectKey: 'REL',
    repoName: 'acme/commerce-monorepo',
    commitSha: '7c4a91e',
    previousGoodSha: '4b2d80c',
    title: 'Checkout Ledger v4.18 — Drop Legacy Token Column & Partition Orders',
    environment: 'production-us-east',
    serviceId: 'checkout-core',
    serviceGraphNodeId: 'tg:service:checkout-core',
    teamGraphNodeId: 'tg:team:checkout-platform',
    author: {
      accountId: 'usr-dev-marcus',
      displayName: 'Marcus Chen',
      role: 'Staff Payments Engineer',
      graphNodeId: 'tg:user:marcus-chen'
    },
    releaseCaptain: {
      accountId: 'usr-cap-elena',
      displayName: 'Elena Rostova',
      role: 'Release Captain',
      graphNodeId: 'tg:user:elena-rostova'
    },
    onCallOwner: {
      accountId: 'usr-sre-priya',
      displayName: 'Priya Nair',
      role: 'On-Call Service Owner',
      graphNodeId: 'tg:user:priya-nair'
    },
    schemaMigration: {
      migrationId: '20261203_04_drop_legacy_token',
      strategy: 'DROP_COLUMN',
      ddlPreview: 'ALTER TABLE checkout_orders DROP COLUMN legacy_payment_token;',
      forwardDryRunExitCode: 0,
      backwardDryRunExitCode: 2,
      dualReadWindowHours: 0,
      affectedTables: ['checkout_orders', 'payment_intents']
    },
    canary: {
      flagKey: 'ff.checkout.ledger_v4_18',
      stagePercent: 25,
      baselineP99Ms: 112,
      canaryP99Ms: 168,
      errorBudgetBurnPctPerHr: 6.4,
      errorRatePct: 0.92,
      instantKillSwitchVerified: true
    },
    downstreamDependents: [
      {
        serviceId: 'payment-gateway',
        serviceName: 'Payment Gateway',
        teamName: 'Payments Core',
        graphNodeId: 'tg:service:payment-gateway',
        teamGraphNodeId: 'tg:team:payments-core',
        tier: 'TIER_0',
        rpmSharePct: 68,
        coupling: 'SYNC_RPC'
      },
      {
        serviceId: 'fraud-scoring',
        serviceName: 'Fraud Risk Engine',
        teamName: 'Trust & Risk',
        graphNodeId: 'tg:service:fraud-scoring',
        teamGraphNodeId: 'tg:team:trust-risk',
        tier: 'TIER_0',
        rpmSharePct: 44,
        coupling: 'SYNC_RPC'
      },
      {
        serviceId: 'invoice-ledger',
        serviceName: 'Invoice Ledger',
        teamName: 'FinOps Platform',
        graphNodeId: 'tg:service:invoice-ledger',
        teamGraphNodeId: 'tg:team:finops-platform',
        tier: 'TIER_1',
        rpmSharePct: 29,
        coupling: 'SHARED_DB'
      }
    ],
    freezePolicy: {
      evaluatedAtUtc: '2026-12-03T15:20:00Z',
      activeFreezeWindow: 'PEAK_CHECKOUT_WINDOW_UTC (14:00-18:00 UTC)',
      inFreezeWindow: true,
      peakTrafficLoadPct: 87,
      quorumApprovals: [
        {
          accountId: 'usr-dev-marcus',
          displayName: 'Marcus Chen',
          role: 'Train Author',
          graphNodeId: 'tg:user:marcus-chen',
          approvedAtUtc: '2026-12-03T15:10:00Z'
        }
      ]
    },
    confluenceAdrPageId: 'CONF-ADR-804',
    confluenceRunbookPageId: 'CONF-RB-804'
  },
  {
    trainId: 'TRAIN-2026.12.03-B',
    jiraIssueKey: 'REL-809',
    projectKey: 'REL',
    repoName: 'acme/commerce-monorepo',
    commitSha: '9f1e20a',
    previousGoodSha: '6d0a44b',
    title: 'Identity Edge Session Cache — Expand-Contract Dual-Write Rollout',
    environment: 'production-eu-west',
    serviceId: 'auth-edge-gateway',
    serviceGraphNodeId: 'tg:service:auth-edge-gateway',
    teamGraphNodeId: 'tg:team:identity-edge',
    author: {
      accountId: 'usr-dev-liam',
      displayName: 'Liam O\'Connor',
      role: 'Principal Auth Engineer',
      graphNodeId: 'tg:user:liam-oconnor'
    },
    releaseCaptain: {
      accountId: 'usr-cap-elena',
      displayName: 'Elena Rostova',
      role: 'Release Captain',
      graphNodeId: 'tg:user:elena-rostova'
    },
    onCallOwner: {
      accountId: 'usr-sre-kenji',
      displayName: 'Kenji Sato',
      role: 'On-Call Service Owner',
      graphNodeId: 'tg:user:kenji-sato'
    },
    schemaMigration: {
      migrationId: '20261203_02_expand_session_v2',
      strategy: 'ZERO_DOWNTIME_EXPAND_CONTRACT',
      ddlPreview: 'ALTER TABLE edge_sessions ADD COLUMN token_hash_v2 VARCHAR(64) NULL;',
      forwardDryRunExitCode: 0,
      backwardDryRunExitCode: 0,
      dualReadWindowHours: 48,
      affectedTables: ['edge_sessions']
    },
    canary: {
      flagKey: 'ff.auth.edge_session_v2',
      stagePercent: 5,
      baselineP99Ms: 38,
      canaryP99Ms: 41,
      errorBudgetBurnPctPerHr: 0.8,
      errorRatePct: 0.04,
      instantKillSwitchVerified: true
    },
    downstreamDependents: [
      {
        serviceId: 'checkout-core',
        serviceName: 'Checkout Core',
        teamName: 'Checkout Platform',
        graphNodeId: 'tg:service:checkout-core',
        teamGraphNodeId: 'tg:team:checkout-platform',
        tier: 'TIER_0',
        rpmSharePct: 52,
        coupling: 'SYNC_RPC'
      },
      {
        serviceId: 'mobile-bff',
        serviceName: 'Mobile BFF',
        teamName: 'Client Experience',
        graphNodeId: 'tg:service:mobile-bff',
        teamGraphNodeId: 'tg:team:client-experience',
        tier: 'TIER_1',
        rpmSharePct: 31,
        coupling: 'SYNC_RPC'
      }
    ],
    freezePolicy: {
      evaluatedAtUtc: '2026-12-03T10:15:00Z',
      activeFreezeWindow: null,
      inFreezeWindow: false,
      peakTrafficLoadPct: 49,
      quorumApprovals: [
        {
          accountId: 'usr-cap-elena',
          displayName: 'Elena Rostova',
          role: 'Release Captain',
          graphNodeId: 'tg:user:elena-rostova',
          approvedAtUtc: '2026-12-03T10:05:00Z'
        },
        {
          accountId: 'usr-sre-kenji',
          displayName: 'Kenji Sato',
          role: 'On-Call Service Owner',
          graphNodeId: 'tg:user:kenji-sato',
          approvedAtUtc: '2026-12-03T10:12:00Z'
        }
      ]
    },
    confluenceAdrPageId: 'CONF-ADR-809',
    confluenceRunbookPageId: 'CONF-RB-809'
  },
  {
    trainId: 'TRAIN-2026.12.03-C',
    jiraIssueKey: 'REL-812',
    projectKey: 'REL',
    repoName: 'acme/commerce-monorepo',
    commitSha: '3b8d55f',
    previousGoodSha: '1c7e90d',
    title: 'Ledger Settlement Batcher — Concurrent Index & 50% Canary Expansion',
    environment: 'production-us-west',
    serviceId: 'ledger-settlement',
    serviceGraphNodeId: 'tg:service:ledger-settlement',
    teamGraphNodeId: 'tg:team:finops-platform',
    author: {
      accountId: 'usr-dev-sofia',
      displayName: 'Sofia Alvarez',
      role: 'Senior Distributed Systems Engineer',
      graphNodeId: 'tg:user:sofia-alvarez'
    },
    releaseCaptain: {
      accountId: 'usr-cap-elena',
      displayName: 'Elena Rostova',
      role: 'Release Captain',
      graphNodeId: 'tg:user:elena-rostova'
    },
    onCallOwner: {
      accountId: 'usr-sre-priya',
      displayName: 'Priya Nair',
      role: 'On-Call Service Owner',
      graphNodeId: 'tg:user:priya-nair'
    },
    schemaMigration: {
      migrationId: '20261203_07_add_settlement_idx',
      strategy: 'ADDITIVE_ONLY',
      ddlPreview: 'CREATE INDEX CONCURRENTLY idx_settlement_batch_utc ON settlements (batch_utc);',
      forwardDryRunExitCode: 0,
      backwardDryRunExitCode: 0,
      dualReadWindowHours: 24,
      affectedTables: ['settlements']
    },
    canary: {
      flagKey: 'ff.ledger.settlement_batcher_v3',
      stagePercent: 50,
      baselineP99Ms: 145,
      canaryP99Ms: 174,
      errorBudgetBurnPctPerHr: 2.9,
      errorRatePct: 0.28,
      instantKillSwitchVerified: true
    },
    downstreamDependents: [
      {
        serviceId: 'payout-dispatcher',
        serviceName: 'Payout Dispatcher',
        teamName: 'FinOps Platform',
        graphNodeId: 'tg:service:payout-dispatcher',
        teamGraphNodeId: 'tg:team:finops-platform',
        tier: 'TIER_1',
        rpmSharePct: 36,
        coupling: 'ASYNC_EVENT'
      },
      {
        serviceId: 'tax-reporting',
        serviceName: 'Tax Compliance Ledger',
        teamName: 'Compliance Eng',
        graphNodeId: 'tg:service:tax-reporting',
        teamGraphNodeId: 'tg:team:compliance-eng',
        tier: 'TIER_2',
        rpmSharePct: 18,
        coupling: 'ASYNC_EVENT'
      }
    ],
    freezePolicy: {
      evaluatedAtUtc: '2026-12-03T12:40:00Z',
      activeFreezeWindow: null,
      inFreezeWindow: false,
      peakTrafficLoadPct: 64,
      quorumApprovals: [
        {
          accountId: 'usr-cap-elena',
          displayName: 'Elena Rostova',
          role: 'Release Captain',
          graphNodeId: 'tg:user:elena-rostova',
          approvedAtUtc: '2026-12-03T12:30:00Z'
        }
      ]
    },
    confluenceAdrPageId: 'CONF-ADR-812',
    confluenceRunbookPageId: 'CONF-RB-812'
  },
  {
    trainId: 'TRAIN-2026.12.03-D',
    jiraIssueKey: 'REL-815',
    projectKey: 'REL',
    repoName: 'acme/search-platform',
    commitSha: 'e45c11a',
    previousGoodSha: 'c82a03e',
    title: 'Catalog Vector Re-Ranker — Blocking Table Alter & Unverified Kill Switch',
    environment: 'production-ap-south',
    serviceId: 'search-indexer',
    serviceGraphNodeId: 'tg:service:search-indexer',
    teamGraphNodeId: 'tg:team:discovery-search',
    author: {
      accountId: 'usr-dev-devon',
      displayName: 'Devon Brooks',
      role: 'Search Infrastructure Engineer',
      graphNodeId: 'tg:user:devon-brooks'
    },
    releaseCaptain: {
      accountId: 'usr-cap-elena',
      displayName: 'Elena Rostova',
      role: 'Release Captain',
      graphNodeId: 'tg:user:elena-rostova'
    },
    onCallOwner: {
      accountId: 'usr-sre-kenji',
      displayName: 'Kenji Sato',
      role: 'On-Call Service Owner',
      graphNodeId: 'tg:user:kenji-sato'
    },
    schemaMigration: {
      migrationId: '20261203_09_alter_embedding_type',
      strategy: 'LOCK_TABLE_ALTER',
      ddlPreview: 'ALTER TABLE product_vectors ALTER COLUMN embedding TYPE vector(1536);',
      forwardDryRunExitCode: 0,
      backwardDryRunExitCode: 1,
      dualReadWindowHours: 0,
      affectedTables: ['product_vectors']
    },
    canary: {
      flagKey: 'ff.search.vector_reranker_v2',
      stagePercent: 25,
      baselineP99Ms: 62,
      canaryP99Ms: 96,
      errorBudgetBurnPctPerHr: 3.4,
      errorRatePct: 0.45,
      instantKillSwitchVerified: false
    },
    downstreamDependents: [
      {
        serviceId: 'storefront-ssr',
        serviceName: 'Storefront SSR',
        teamName: 'Client Experience',
        graphNodeId: 'tg:service:storefront-ssr',
        teamGraphNodeId: 'tg:team:client-experience',
        tier: 'TIER_0',
        rpmSharePct: 58,
        coupling: 'SYNC_RPC'
      },
      {
        serviceId: 'recs-feed',
        serviceName: 'Recommendations Feed',
        teamName: 'Discovery ML',
        graphNodeId: 'tg:service:recs-feed',
        teamGraphNodeId: 'tg:team:discovery-ml',
        tier: 'TIER_1',
        rpmSharePct: 24,
        coupling: 'ASYNC_EVENT'
      }
    ],
    freezePolicy: {
      evaluatedAtUtc: '2026-12-03T11:00:00Z',
      activeFreezeWindow: null,
      inFreezeWindow: false,
      peakTrafficLoadPct: 58,
      quorumApprovals: [
        {
          accountId: 'usr-cap-elena',
          displayName: 'Elena Rostova',
          role: 'Release Captain',
          graphNodeId: 'tg:user:elena-rostova',
          approvedAtUtc: '2026-12-03T10:50:00Z'
        },
        {
          accountId: 'usr-sre-kenji',
          displayName: 'Kenji Sato',
          role: 'On-Call Service Owner',
          graphNodeId: 'tg:user:kenji-sato',
          approvedAtUtc: '2026-12-03T10:55:00Z'
        }
      ]
    },
    confluenceAdrPageId: 'CONF-ADR-815',
    confluenceRunbookPageId: 'CONF-RB-815'
  }
];

export function cloneTrains(): ReleaseTrainRecord[] {
  return JSON.parse(JSON.stringify(SEED_TRAINS)) as ReleaseTrainRecord[];
}

export function findTrainByKeyOrId(
  trains: ReleaseTrainRecord[],
  keyOrId?: string | null
): ReleaseTrainRecord {
  const normalized = (keyOrId ?? '').trim().toUpperCase();
  if (!normalized) return trains[0];
  const found = trains.find(
    (t) =>
      t.trainId.toUpperCase() === normalized ||
      t.jiraIssueKey.toUpperCase() === normalized ||
      t.serviceId.toUpperCase() === normalized
  );
  return found ?? trains[0];
}
