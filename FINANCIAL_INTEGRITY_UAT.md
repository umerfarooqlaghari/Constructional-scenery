# V0.8 financial integrity — release review
Do not merge/deploy without full backend Jest, frontend build, PostgreSQL staging UAT and Ben's sign-off. No historical records were changed.
- FIN-01/02/03/05/06/07: previous branch patches; arithmetic functions passed 138,130 synthetic cases. PO validation/concurrency require real database tests.
- FIN-04: separate budgeted subtotal, unbudgeted costs and all costs; profit is not company-wide.
- FIN-08: draft processing checks exact membership, finalised state, VAT, gross, withholding, net, and locks existing rows. Books only validated IDs. Rejects legacy pennies that fail reconciliation: Ben must review rather than silently rewrite. Concurrent new timesheet inserts, syncLabourCosts/reopen/CSV and post-processing adjustments still need integration tests and business policy review.
- FIN-09: management allocation requires Ben's agreed allocation basis (overtime/allowances/weekly adjustments).
- FIN-10: manual invoice identity and whether manual revenue belongs in dashboard Xero figure require Ben's accounting policy; don't silently deduplicate or alter revenue.
- Other outstanding: full regression suite and route/PDF/export/import coverage, exact historical ledger snapshots, schema checks, production deployment.
