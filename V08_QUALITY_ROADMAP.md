# TheOffice quality programme — target 95/100
Scores are indicative engineering judgments, not certification. Do not increase them without evidence.
| Workstream | Initial score | Acceptance evidence |
|---|---:|---|
| Testing and reliability | 64 | CI green; database integration on isolated staging; concurrency, failure recovery and duplicate tests; no unexplained regressions |
| Security and resilience | 72 | Role/route matrix signed off; remove unintended guest access; dependency review; backup restoration tested; secrets and audit review |
| Automation | 80 | Daily-close idempotence and missed-run visibility; automated regression runs; daily exception digest; no accidental sends or payments |
| User experience | 83 | Phone/tablet and desktop checks; 44px controls; no horizontal scrolling on daily production cards; clear date, status and money basis; key numbers in one screen; accessible keyboard/contrast; Ben and Warren acceptance |
| Data integration | 85 | One source of truth per figure; end-to-end attendance/timesheet/payroll/PO/Xero reconciliation; clearly separated booked, committed and cash |
| Financial intelligence | 86 | Exact totals, historical basis, sign-off on invoice and management allocation; daily budget movement reconciled |
| Functionality | 90 | All agreed scope and existing UAT-Changes reviewed; no added scope before core reliability |
| Business suitability | 96 | Acceptance of actual workflows by Warren, Ben and HOD users |
## Immediate changes in this branch
- Preserve commercial quote and sales guest denials; add explicit MD daily access routes and tests.
- Daily mobile overview: four large KPIs, readable date, 44px controls, financial detail on demand, production cards instead of horizontal table, department and trend views on demand.
## Security findings needing explicit policy sign-off
Existing guest policy includes forecasting writes, IT credential reads and backup download routes. Do not broaden access. Restrict these privileges after reviewing business intent, frontend behavior, existing tests and staff needs. No claim of a completed penetration test.
## Operational release gate
CI is not a substitute for staging. Confirm secure backup restore on isolated database, encryption key availability, log review, rollback, access and full payroll/cost loop. No production merge or deployment before approval.

## Security increment — sensitive data
Guest access to decrypted IT credentials and export downloads removed, with explicit staff role gates and no-store responses. Existing accountant/coordinator access retained pending owner approval of a narrower role matrix. Tests verify 401/403, no underlying DB/download call on denial and no-store on successful reads. Forecasting writes, other guest access to payroll/crew reports, and export storage protection remain for review. The repository is public; owner should review whether this is intentional, and check Git history for secrets before considering private visibility. No repository settings have been changed.

## Desktop simulation implementation
Production overview and anchor navigation; daily data exceptions link to source modules; current budget consumption and Management Action Centre side by side, ahead of legacy weekly reports. Existing dark mode/sidebar unchanged. Budget position uses the existing production P&L API, not simulation figures. Unbudgeted costs shown separately; no forecast/cash inference. Device/browser acceptance and exact daily SQL integration remain required. Existing detailed P&L and reports retained. 
