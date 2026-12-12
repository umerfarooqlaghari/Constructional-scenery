import { MigrationInterface, QueryRunner } from 'typeorm';
export class DailyControlRoomSnapshots1797000000000 implements MigrationInterface {
 async up(q: QueryRunner): Promise<void> {
  await q.query(`CREATE TABLE IF NOT EXISTS daily_control_room_snapshots (
    report_date DATE PRIMARY KEY,
    captured_at TIMESTAMPTZ NOT NULL,
    payload JSONB NOT NULL,
    CHECK (jsonb_typeof(payload) = 'object')
  )`);
  await q.query(`CREATE OR REPLACE FUNCTION reject_daily_close_change() RETURNS trigger LANGUAGE plpgsql AS $$
   BEGIN RAISE EXCEPTION 'Daily close snapshots are append-only'; END; $$`);
  await q.query(`DROP TRIGGER IF EXISTS daily_close_immutable ON daily_control_room_snapshots`);
  await q.query(`CREATE TRIGGER daily_close_immutable BEFORE UPDATE OR DELETE ON daily_control_room_snapshots
   FOR EACH ROW EXECUTE FUNCTION reject_daily_close_change()`);
 }
 async down(): Promise<void> {
  // An automated rollback must never erase financial evidence.
  throw new Error('Daily close archive is retained; use an explicit audited migration for retirement');
 }
}
