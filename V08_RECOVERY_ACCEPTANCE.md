# Recovery and resilience acceptance — V0.8
The existing S3 Excel export is a reporting/data export, not proof of a restorable PostgreSQL backup. Some export rows intentionally contain decrypted personal and banking data. Never use real exports in CI or public repositories.
## Before release
1. Verify database-native backups/PITR are enabled, retained and access-controlled. Record provider, retention and last successful timestamp privately.
2. Verify S3 bucket private access, encryption at rest, restricted IAM, lifecycle, access logs and download authorization. Review which staff require access to sensitive exports; avoid storing decrypted credentials in exported workbooks.
3. Restore a backup into an isolated non-production database with network/email/Xero/payroll connections disabled. Do not overwrite production.
4. Verify schema/migration version, row counts, referential integrity, representative financial totals and encryption-key availability using controlled access. Do not print personal data or keys.
5. Run the full application and CI/staging smoke tests, including role matrix, attendance to payroll to cost reports, PO approval, daily reporting and archival.
6. Measure recovery time and data-loss window; Warren and Umer agree acceptable RTO/RPO. Record restore outcome, rollback steps and responsible person.
7. Test return to prior application revision against a staging schema. Preserve append-only archives; no automated destructive migration rollback.
## Evidence required
Backup status and restore report, successful CI run at exact release SHA, staging migration log, recovery timings and approved access matrix. None of these live environment checks is claimed completed by this document.
