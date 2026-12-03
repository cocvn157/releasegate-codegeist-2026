# ReleaseGate Rovo

**ReleaseGate Rovo** is an Atlassian Forge + Rovo application for **Atlassian Codegeist 2026** (Track 1: **Apps for Software Teams**, targeting Best Rovo Agent & Skill, Best Rovo MCP Server Integration, and Best Teamwork Graph Integration).

It acts as a deterministic release-train gatekeeper inside Jira Issues and Jira Global Pages (`ReleaseGate Rovo Control Room`), auditing monorepo and microservice release trains across four hard gates before traffic shifts or database schemas mutate:

1. **Schema & DB Migration Forward/Backward Dry-Run Lock (`SCHEMA_MIGRATION_LOCK`)** — Blocks destructive DDL (`DROP_COLUMN`, `LOCK_TABLE_ALTER`, `DROP TABLE`, `TRUNCATE`) or non-zero backward dry-run exits, guiding teams to `ZERO_DOWNTIME_EXPAND_CONTRACT` with a 24-hour dual-read window.
2. **Feature-Flag Progressive Canary Blast-Radius Score (`CANARY_BLAST_RADIUS`)** — Combines canary ring percentage, `p99` latency delta, hourly SLO error-budget burn, and cross-team **Teamwork Graph** downstream dependencies (`TIER_0` / `TIER_1` / `TIER_2`, `SYNC_RPC`, `SHARED_DB`, `ASYNC_EVENT`).
3. **UTC Freeze-Window & On-Call Quorum Guard (`FREEZE_QUORUM_GUARD`)** — Enforces UTC production freeze windows, peak cluster load budgets, and two-person independent quorum (blocking train authors from solo-approving their own canary rollout).
4. **Deterministic Rollback Receipt & Rovo MCP Control Dispatch (`ROLLBACK_RECEIPT_MCP`)** — Validates `previousGoodSha`, feature-flag instant kill switches, and FIPS 180-4 SHA-256 hash-chained rollback receipts persisted in `@forge/kvs`, supporting `approve_canary`, `hold_migration`, and `generate_postrelease_check`.

## Live Links

- **GitHub Repository:** https://github.com/cocvn157/releasegate-codegeist-2026
- **Live Interactive Control Room (GitHub Pages):** https://cocvn157.github.io/releasegate-codegeist-2026/
- **HD Demo Video (Direct CDN):** https://cdn.jsdelivr.net/gh/cocvn157/releasegate-codegeist-2026@media/releasegate-demo.mp4

## Architecture

- `manifest.yml` — Forge Node.js 22.x manifest (`jira:issuePanel`, `jira:globalPage`, `rovo:agent`, `rovo:skill`, `rovo:mcp`, and 4 `action` modules + Teamwork Graph scopes).
- `src/shared/` — Pure deterministic Release Readiness Engine (`releaseEngine.ts`), Teamwork Graph blast-radius topology (`blastGraph.ts`), FIPS 180-4 SHA-256 rollback receipt ledger & Jira ADF v1 exporter (`rollbackLedger.ts`), and Rovo MCP bridge (`mcpBridge.ts`).
- `src/forge/` — Forge resolver (`resolver.ts`), Rovo action handlers (`rovoActions.ts`), and `@forge/kvs` + Jira REST API v3 service (`forgeDataService.ts`).
- `src/web/` — Atlassian Jira/Compass engineering control-room UI bundled into `static/dist/` via `esbuild`.
- `skills/releasegate-train-skill/SKILL.md` — Rovo skill enforcing grounded citations and separation-of-duties governance.

## Local Build & Verification

```powershell
npm.cmd install
npx.cmd tsc --noEmit
npm.cmd run build
npm.cmd run test
npm.cmd run validate:manifest
```

## Forge Deployment (Shared 90-Day Developer Site)

`manifest.yml` uses a synthetic placeholder App ID (`ari:cloud:ecosystem::app/00000000-0000-4000-8000-000000000000`) so you can register and deploy cleanly onto your shared 90-day Atlassian developer site:

```powershell
forge login
npm.cmd run build
forge register --name "ReleaseGate Rovo"
forge deploy -e development
forge install --site <your-90day-site>.atlassian.net --product jira --environment development
```

## License

MIT License — see [LICENSE](./LICENSE).
