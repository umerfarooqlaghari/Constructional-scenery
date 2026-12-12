# Daily control room — UAT handover
Branch depends on financial-integrity repair (bc1e55c). Do not deploy before that branch is reviewed and merged.
## Delivered
MD-only read API, existing dashboard card, UK calendar dates, today/yesterday/week/month/custom date, 60-second refresh, partial-data warning, source-separated daily labour and PO values. Existing weekly widgets and current P&L remain untouched except misleading weekly crew label.
## Limits and acceptance
- Finalised timesheet entries supersede attendance for the same week; drafts are not counted as attendance. Verify an IN/OUT update, finalisation and multi-production crew.
- Verified daily amounts are reconstructed using stored rates and entries. They are not ledger totals; weekly rounding, imported lump sums and later adjustments need separate reconciliation. Missing snapshots and duplicate days are flagged, not invented.
- Roster coverage uses currently active production assignments, not historical rosters; weekends and off-days may be unmarked. Validate with actual tablet users.
- PO date is original order date, current status; not approval timestamp, supplier payment or Xero cash. Check issue/approve/void.
- No historical frozen snapshots yet. Add audited, immutable day-close capture only after UAT and accounting sign-off (separate migration/job); current historical selections reconstruct current records.
- Existing P&L is current, not date-filtered. Future work: budget remaining against period-end ledger, actual cash, day-close snapshots and all historic financial reconciliations.
- Run full backend Jest and frontend TypeScript/build, check SQL against UAT schema and performance for 31-day queries. Test MD only and denied non-MD access.
