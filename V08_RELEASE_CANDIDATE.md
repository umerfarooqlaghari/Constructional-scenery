# TheOffice V0.8 — finance + daily control room RC1
**Not approved for production.** Integrates both repair branches; no live data, settings or deploy target changed.
## Included
- Financial repair (8603f2d) and daily dashboard (9b5b498).
- Consistent current withholding in CSV, withholding summary and timesheet PDF. CSV uses processed payment amounts when present.
- Optional immutable day-close observations, not audited ledger closes. Capture at 23:55 Europe/London only if DAILY_CLOSE_ENABLED=true after migration and UAT. Never backfill missed days; prior observations remain immutable. API GET /api/dashboard/daily-close?date=YYYY-MM-DD is MD-only. UI archive display and historical profit variance remain outstanding.
- The snapshot carries current production P&L and daily captured labour/PO figures; financial uncertainty warnings remain inside the payload. No actual cash/bank data is inferred. Captures are not treated as historical accounts.
## Release gate
1. Run backend npm ci && npm test; frontend npm ci && npx tsc --noEmit && npm run build in an isolated checkout. No production credentials, no live payroll, no email sends.
2. Run database migrations on a disposable staging copy; verify snapshots, retry/duplicate protection, all queries and access restrictions. Do not set DAILY_CLOSE_ENABLED before explicit approval.
3. Test real attendance, draft/verified transitions, PO issue/void, pay run guard, and compare totals to Ben's accounts. Confirm VAT, PAYE withholding configuration, management allocation and manual invoice policy. Confirm historical hire calculation and source date conventions.
4. Review active UAT-Changes branch separately; RC1 does not integrate unrelated changes from that branch. Resolve merge conflicts explicitly.
5. Keep finance repair and daily dashboard review PRs open pending UAT. No main merge or deployment yet. Never silently correct historical/finalised data.

## First CI run (48853816208)
969/977 tests passed; 47/50 suites passed. Frontend type-check and build passed. Seven assertions expected guest read access denied by existing global policy; keep restrictions, test authorized staff and denial. Excel residual allocation now requires exact sum and anchor, at most one penny per line from exact Excel share. MD-only daily routes explicitly registered; new HTTP authorization tests. Accounting and access-policy choices require owner acceptance before deployment.
