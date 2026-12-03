import type {
  BlastRadiusAnalysis,
  LedgerVerificationResult,
  McpControlCommand,
  ReleaseEvaluation,
  ReleaseTrainRecord,
  RollbackReceiptEntry
} from './types';

// Pure FIPS 180-4 SHA-256 (works identically in Forge Node.js runtime and browser Custom UI)
const K256 = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ]);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

function canonicalPayload(entry: Omit<RollbackReceiptEntry, 'hash'>): string {
  return JSON.stringify({
    seq: entry.seq,
    trainId: entry.trainId,
    jiraIssueKey: entry.jiraIssueKey,
    controlAction: entry.controlAction,
    verdict: entry.verdict,
    readinessScore: entry.readinessScore,
    rollbackTargetSha: entry.rollbackTargetSha,
    flagKey: entry.flagKey,
    actorId: entry.actorId,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    rationale: entry.rationale,
    recordedAtUtc: entry.recordedAtUtc,
    prevHash: entry.prevHash
  });
}

export function buildSeedReceipts(trains: ReleaseTrainRecord[]): Record<string, RollbackReceiptEntry[]> {
  const receipts: Record<string, RollbackReceiptEntry[]> = {};
  for (const train of trains) {
    if (train.trainId === 'TRAIN-2026.12.03-B') {
      const base: Omit<RollbackReceiptEntry, 'hash'> = {
        seq: 1,
        trainId: train.trainId,
        jiraIssueKey: train.jiraIssueKey,
        controlAction: 'approve_canary',
        verdict: 'READY_TO_ADVANCE',
        readinessScore: 100,
        rollbackTargetSha: train.previousGoodSha,
        flagKey: train.canary.flagKey,
        actorId: train.releaseCaptain.accountId,
        actorName: train.releaseCaptain.displayName,
        actorRole: train.releaseCaptain.role,
        rationale:
          'Expand-contract migration dry-run exited 0; 5% canary within +3ms p99 SLA and 2/2 quorum approved.',
        recordedAtUtc: '2026-12-03T10:14:00Z',
        prevHash: GENESIS_HASH
      };
      receipts[train.trainId] = [{ ...base, hash: sha256Hex(canonicalPayload(base)) }];
    } else if (train.trainId === 'TRAIN-2026.12.03-A') {
      const base: Omit<RollbackReceiptEntry, 'hash'> = {
        seq: 1,
        trainId: train.trainId,
        jiraIssueKey: train.jiraIssueKey,
        controlAction: 'hold_migration',
        verdict: 'BLOCKED_HOLD_MIGRATION',
        readinessScore: 14,
        rollbackTargetSha: train.previousGoodSha,
        flagKey: train.canary.flagKey,
        actorId: train.onCallOwner.accountId,
        actorName: train.onCallOwner.displayName,
        actorRole: train.onCallOwner.role,
        rationale:
          'Blocked destructive DROP_COLUMN migration and froze 25% canary during PEAK_CHECKOUT_WINDOW_UTC.',
        recordedAtUtc: '2026-12-03T15:21:00Z',
        prevHash: GENESIS_HASH
      };
      receipts[train.trainId] = [{ ...base, hash: sha256Hex(canonicalPayload(base)) }];
    } else {
      receipts[train.trainId] = [];
    }
  }
  return receipts;
}

export function verifyReceiptChain(ledger: RollbackReceiptEntry[]): LedgerVerificationResult {
  if (ledger.length === 0) {
    return {
      valid: true,
      entryCount: 0,
      brokenAtSeq: null,
      reason: 'No rollback receipts recorded yet.',
      latestHash: GENESIS_HASH
    };
  }

  let expectedPrev = GENESIS_HASH;
  for (let i = 0; i < ledger.length; i++) {
    const entry = ledger[i];
    if (entry.seq !== i + 1) {
      return {
        valid: false,
        entryCount: ledger.length,
        brokenAtSeq: entry.seq,
        reason: `Sequence gap detected at seq ${entry.seq} (expected ${i + 1}).`,
        latestHash: entry.hash
      };
    }
    if (entry.prevHash !== expectedPrev) {
      return {
        valid: false,
        entryCount: ledger.length,
        brokenAtSeq: entry.seq,
        reason: `prevHash mismatch at seq ${entry.seq}.`,
        latestHash: entry.hash
      };
    }
    const recomputed = sha256Hex(canonicalPayload({
      seq: entry.seq,
      trainId: entry.trainId,
      jiraIssueKey: entry.jiraIssueKey,
      controlAction: entry.controlAction,
      verdict: entry.verdict,
      readinessScore: entry.readinessScore,
      rollbackTargetSha: entry.rollbackTargetSha,
      flagKey: entry.flagKey,
      actorId: entry.actorId,
      actorName: entry.actorName,
      actorRole: entry.actorRole,
      rationale: entry.rationale,
      recordedAtUtc: entry.recordedAtUtc,
      prevHash: entry.prevHash
    }));
    if (recomputed !== entry.hash) {
      return {
        valid: false,
        entryCount: ledger.length,
        brokenAtSeq: entry.seq,
        reason: `SHA-256 digest tampered at seq ${entry.seq}.`,
        latestHash: entry.hash
      };
    }
    expectedPrev = entry.hash;
  }

  return {
    valid: true,
    entryCount: ledger.length,
    brokenAtSeq: null,
    reason: `All ${ledger.length} receipt(s) verified against FIPS 180-4 SHA-256 chain.`,
    latestHash: ledger[ledger.length - 1].hash
  };
}

export function appendRollbackReceipt(
  train: ReleaseTrainRecord,
  evaluation: ReleaseEvaluation,
  existingLedger: RollbackReceiptEntry[],
  input: {
    controlAction: McpControlCommand;
    actorId: string;
    actorName: string;
    actorRole?: string;
    rationale: string;
    recordedAtUtc?: string;
  }
): {
  ok: boolean;
  error?: string;
  ledger: RollbackReceiptEntry[];
  verification: LedgerVerificationResult;
} {
  const cleanRationale = input.rationale.trim();
  const cleanActorId = input.actorId.trim();
  const cleanActorName = input.actorName.trim();

  if (!cleanActorId || !cleanActorName) {
    return {
      ok: false,
      error: 'actorId and actorName are required to record a rollback receipt.',
      ledger: existingLedger,
      verification: verifyReceiptChain(existingLedger)
    };
  }
  if (cleanRationale.length < 10) {
    return {
      ok: false,
      error: 'Control rationale must be at least 10 characters.',
      ledger: existingLedger,
      verification: verifyReceiptChain(existingLedger)
    };
  }

  // Enforce separation of duties: train author cannot solo-approve canary or override blocks
  if (input.controlAction === 'approve_canary') {
    if (cleanActorId === train.author.accountId) {
      return {
        ok: false,
        error: `Separation of duties: train author ${train.author.displayName} cannot execute approve_canary.`,
        ledger: existingLedger,
        verification: verifyReceiptChain(existingLedger)
      };
    }
    if (evaluation.verdict === 'BLOCKED_HOLD_MIGRATION') {
      return {
        ok: false,
        error: `Cannot execute approve_canary while train ${train.trainId} has hard blockers (${evaluation.hardBlockers[0] ?? 'gate failure'}).`,
        ledger: existingLedger,
        verification: verifyReceiptChain(existingLedger)
      };
    }
  }

  const prevVerification = verifyReceiptChain(existingLedger);
  if (!prevVerification.valid) {
    return {
      ok: false,
      error: `Existing ledger integrity failure: ${prevVerification.reason}`,
      ledger: existingLedger,
      verification: prevVerification
    };
  }

  const prevHash =
    existingLedger.length > 0 ? existingLedger[existingLedger.length - 1].hash : GENESIS_HASH;
  const unsignedEntry: Omit<RollbackReceiptEntry, 'hash'> = {
    seq: existingLedger.length + 1,
    trainId: train.trainId,
    jiraIssueKey: train.jiraIssueKey,
    controlAction: input.controlAction,
    verdict: evaluation.verdict,
    readinessScore: evaluation.readinessScore,
    rollbackTargetSha: train.previousGoodSha,
    flagKey: train.canary.flagKey,
    actorId: cleanActorId,
    actorName: cleanActorName,
    actorRole: input.actorRole?.trim() || 'Release Captain',
    rationale: cleanRationale,
    recordedAtUtc: input.recordedAtUtc ?? new Date().toISOString(),
    prevHash
  };

  const nextEntry: RollbackReceiptEntry = {
    ...unsignedEntry,
    hash: sha256Hex(canonicalPayload(unsignedEntry))
  };

  const updatedLedger = [...existingLedger, nextEntry];
  return {
    ok: true,
    ledger: updatedLedger,
    verification: verifyReceiptChain(updatedLedger)
  };
}

export function tamperReceiptForDrill(ledger: RollbackReceiptEntry[]): RollbackReceiptEntry[] {
  if (ledger.length === 0) return ledger;
  const copy = ledger.map((e) => ({ ...e }));
  copy[0].rationale = `${copy[0].rationale} [TAMPERED_CHECK]`;
  return copy;
}

export function exportReleaseBriefMarkdown(
  train: ReleaseTrainRecord,
  evaluation: ReleaseEvaluation,
  blast: BlastRadiusAnalysis,
  ledger: RollbackReceiptEntry[]
): string {
  const gateLines = evaluation.gates
    .map((g) => `- **${g.title}** [${g.status} ${g.score}/${g.weight}]: ${g.summary}`)
    .join('\n');
  const receiptLine =
    ledger.length > 0
      ? `Latest Receipt #${ledger[ledger.length - 1].seq} (${ledger[ledger.length - 1].controlAction}) · SHA-256 \`${ledger[ledger.length - 1].hash.slice(0, 16)}...\``
      : 'No SHA-256 control receipt recorded yet.';

  return [
    `# ReleaseGate Rovo Brief — ${train.trainId} (${train.jiraIssueKey})`,
    '',
    `- **Title:** ${train.title}`,
    `- **Service:** \`${train.serviceId}\` (${train.environment}) · \`${train.serviceGraphNodeId}\``,
    `- **Verdict:** \`${evaluation.verdict}\` · Readiness \`${evaluation.readinessScore}/100\` · Blast Radius \`${evaluation.blastRadiusScore}/100\``,
    `- **Recommended MCP Control:** \`${evaluation.recommendedControl}\``,
    `- **Rollback Target:** \`${train.previousGoodSha}\` · Flag \`${train.canary.flagKey}\``,
    `- **Affected Teamwork Graph Teams (${blast.affectedTeams.length}):** ${blast.affectedTeams.join(', ')}`,
    '',
    '## Hard Release Gates',
    gateLines,
    '',
    '## Rollback Receipt Ledger',
    receiptLine
  ].join('\n');
}

export function exportReleaseBriefAdf(
  train: ReleaseTrainRecord,
  evaluation: ReleaseEvaluation,
  blast: BlastRadiusAnalysis,
  ledger: RollbackReceiptEntry[]
) {
  const gateItems = evaluation.gates.map((g) => ({
    type: 'listItem',
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: `${g.title} [${g.status} ${g.score}/${g.weight}]: `, marks: [{ type: 'strong' }] },
          { type: 'text', text: g.summary }
        ]
      }
    ]
  }));

  const latest = ledger[ledger.length - 1];
  return {
    version: 1,
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 3 },
        content: [{ type: 'text', text: `ReleaseGate Rovo — ${train.trainId} (${train.jiraIssueKey})` }]
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: `Verdict: ${evaluation.verdict} | Readiness: ${evaluation.readinessScore}/100 | Blast Radius: ${evaluation.blastRadiusScore}/100 | Recommended Control: ${evaluation.recommendedControl}` }
        ]
      },
      {
        type: 'bulletList',
        content: gateItems
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: `Teamwork Graph Teams (${blast.affectedTeams.join(', ')}) | Rollback SHA ${train.previousGoodSha} | ${latest ? `Receipt #${latest.seq} SHA-256 ${latest.hash.slice(0, 16)}...` : 'No receipt yet'}`
          }
        ]
      }
    ]
  };
}
