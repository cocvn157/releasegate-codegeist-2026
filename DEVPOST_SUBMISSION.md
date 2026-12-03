# Atlassian Codegeist 2026 Submission — ReleaseGate Rovo

- **App Name:** ReleaseGate Rovo
- **Primary Track:** Track 1 — Apps for Software Teams (`$120,000` cash prize pool)
- **Bonus Categories Targeted (`$1,500` each):**
  - Best Rovo Agent & Skill (`rovo:agent` + `rovo:skill`)
  - Best Rovo MCP Server Integration (`rovo:mcp` + 4 Forge `action` modules)
  - Best Teamwork Graph Integration (`read:graph:issue:jira`, `read:graph:project:jira`, `read:graph:page:confluence`, `read:graph:team:atlassian`, `read:graph:user:atlassian`)
- **Submission Deadline:** December 23, 2026 (`03:00 VN`)

## Problem Statement

Monorepo and microservice release trains routinely stall or cause customer-facing outages when a seemingly routine Jira ticket hides a destructive `DROP_COLUMN` or blocking `ALTER TABLE` migration, expands a feature-flag canary into Tier-0 synchronous downstream services during peak UTC checkout traffic, or allows a single release author to self-approve a rollout without independent on-call verification or a deterministic rollback receipt.

## What ReleaseGate Rovo Delivers

1. **Jira Issue Panel & Global Control Room (`ReleaseGate Rovo Train Gate` / `ReleaseGate Rovo Control Room`):**
   - Evaluates every release train across 4 hard gates (`SCHEMA_MIGRATION_LOCK`, `CANARY_BLAST_RADIUS`, `FREEZE_QUORUM_GUARD`, `ROLLBACK_RECEIPT_MCP`) into a deterministic `0–100` readiness score and actionable verdict (`READY_TO_ADVANCE`, `CANARY_HOLD_REVIEW`, `BLOCKED_HOLD_MIGRATION`).
2. **Non-Destructive What-If Gate Evaluator:**
   - Lets Release Captains test converting destructive `DROP_COLUMN` DDL into `ZERO_DOWNTIME_EXPAND_CONTRACT`, verifying backward rollback dry-runs, throttling canary traffic, shifting deployment slots outside UTC freeze windows, and adding two-person independent quorum before touching production.
3. **Teamwork Graph Canary Blast-Radius Explorer:**
   - Renders an interactive `940×300` SVG dependency topology (`Release Train / Feature Flag -> Root Service -> Tier-0/1/2 Downstream Dependents -> Consumer Teams`) with depth toggle (`Depth 1` / `Depth 2`) and per-node Teamwork Graph URN inspection.
4. **Rovo Agent (`ReleaseGate Rovo Co-Pilot`), Rovo Skill & MCP Server:**
   - Exposes 4 Forge actions (`evaluate-release-train`, `simulate-release-whatif`, `inspect-blast-radius`, `dispatch-release-control`) with 5-step grounded reasoning traces and Jira/Confluence/Teamwork Graph citations.
5. **Deterministic Rollback Receipt Ledger (FIPS 180-4 SHA-256) & Jira ADF v1 Export:**
   - Executes `approve_canary`, `hold_migration`, or `generate_postrelease_check`, enforces author separation-of-duties, seals hash-chained receipts in `@forge/kvs`, includes a live Tamper Detection Drill, and exports Markdown or Jira ADF v1 packets.

## Forge Deployment Steps (Shared 90-Day Developer Site — PowerShell)

ReleaseGate Rovo uses a synthetic placeholder app ID in `manifest.yml` (`ari:cloud:ecosystem::app/00000000-0000-4000-8000-000000000000`) and deploys cleanly alongside existing entries on your shared 90-day Atlassian developer site:

```powershell
# 1. Authenticate Forge CLI
forge login

# 2. Build Custom UI bundle, run 51 unit tests & Forge AST lint
npm.cmd run build
npm.cmd run test
npm.cmd run validate:manifest

# 3. Register a new Forge App ID into manifest.yml, deploy, and install into Jira
forge register --name "ReleaseGate Rovo"
forge deploy -e development
forge install --site <your-90day-site>.atlassian.net --product jira --environment development
```

## Links

- **GitHub Repository:** https://github.com/cocvn157/releasegate-codegeist-2026
- **Live Standalone App (GitHub Pages):** https://cocvn157.github.io/releasegate-codegeist-2026/
- **HD Demo Video (Direct CDN):** https://cdn.jsdelivr.net/gh/cocvn157/releasegate-codegeist-2026@media/releasegate-demo.mp4
