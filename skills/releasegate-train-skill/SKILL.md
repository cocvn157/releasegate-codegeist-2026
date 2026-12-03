---
name: releasegate-train-skill
description: Evaluate monorepo and microservice release trains across schema migration dry-runs, progressive canary blast radius, UTC freeze windows, Teamwork Graph downstream dependents, and deterministic SHA-256 rollback receipts.
---

# ReleaseGate Rovo Release Train Skill

Use this skill whenever a Release Captain, Platform Engineer, or On-Call Service Owner asks whether a monorepo or microservice release train is safe to advance, needs a non-destructive What-If remediation check, wants to inspect Teamwork Graph canary blast radius, or requests executing `approve_canary`, `hold_migration`, or `generate_postrelease_check`.

## Mandatory Release Governance Rules

1. **Ground every decision in live tool output**:
   - Call `evaluate-release-train` first to inspect all 4 hard gates (`SCHEMA_MIGRATION_LOCK`, `CANARY_BLAST_RADIUS`, `FREEZE_QUORUM_GUARD`, and `ROLLBACK_RECEIPT_MCP`).
   - Cite exact Jira release keys (e.g. `REL-804`), Release Train IDs (e.g. `TRAIN-2026.12.03-A`), migration revision IDs, and Teamwork Graph node URNs (`tg:service:...`, `tg:team:...`, `tg:user:...`).
2. **Non-destructive What-If simulation**:
   - Call `simulate-release-whatif` to test switching destructive `DROP_COLUMN` DDL to `ZERO_DOWNTIME_EXPAND_CONTRACT`, throttling canary percentages, shifting deployment slots outside UTC freeze windows, or adding independent on-call quorum sign-offs without mutating Forge storage.
3. **Verify Teamwork Graph progressive canary blast radius**:
   - Call `inspect-blast-radius` to measure downstream service fan-out, consumer teams, `p99` latency delta, and hourly SLO error-budget burn before expanding canary traffic.
4. **Enforce UTC freeze-window & non-author quorum**:
   - Never allow a release train author (`author.accountId`) to solo-approve `approve_canary` or bypass a UTC production freeze window without an independent on-call Service Owner sign-off.
5. **Deterministic MCP control & SHA-256 rollback receipts**:
   - Call `dispatch-release-control` (`approve_canary`, `hold_migration`, or `generate_postrelease_check`) only when explicitly asked to record a control decision into the FIPS 180-4 SHA-256 hash-chained receipt ledger.
