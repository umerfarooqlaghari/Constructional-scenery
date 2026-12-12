'use strict';
// One immutable observation of the current daily report and current budget P&L.
// Never backfill a day-close using later data. No production write unless scheduler is explicitly enabled.
const { ukToday, loadDaily } = require('./dailyControlRoom');
const { buildProductionPL, sumPL } = require('./liveCostService');
async function captureDailyClose(pool, now = new Date()) {
 const date=ukToday(now), client=await pool.connect();
 let inserting=false;
 try{
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
  // A completed observation must not depend on today's mutable source records on retry.
  const existing=await client.query('SELECT report_date FROM daily_control_room_snapshots WHERE report_date=$1',[date]);
  if(existing.rows.length){
   await client.query('COMMIT');
   return {date,created:false};
  }
  const daily=await loadDaily(client,{from:date,to:date},now);
  const {rows:productions}=await client.query("SELECT id,name,production_code,status,contract_type FROM productions WHERE status IN ('pre_production','active_build','strike')");
  const pl=await buildProductionPL(client,productions);
  const payload={schema_version:1,date,captured_at:now.toISOString(),basis:'observed_current_records_at_capture',daily,budget_pl:{productions:pl,totals:sumPL(pl)}};
  inserting=true;
  const {rows}=await client.query(`INSERT INTO daily_control_room_snapshots (report_date,captured_at,payload)
    VALUES ($1,$2,$3::jsonb) ON CONFLICT (report_date) DO NOTHING RETURNING report_date`,[date,now.toISOString(),JSON.stringify(payload)]);
  await client.query('COMMIT');
  return {date,created:rows.length===1};
 }catch(e){
  await client.query('ROLLBACK');
  // PostgreSQL repeatable-read can reject a concurrent unique-key insert with 40001.
  // Only acknowledge a duplicate after a fresh read proves the winner committed.
  if(inserting && e.code==='40001'){
   const existing=await client.query('SELECT report_date FROM daily_control_room_snapshots WHERE report_date=$1',[date]);
   if(existing.rows.length)return {date,created:false};
  }
  throw e;
 }finally{client.release();}
}
async function getDailyClose(req,res){
 const date=String(req.query.date||'');
 try{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)throw Error('Invalid date');
 }catch{return res.status(400).json({error:'Valid YYYY-MM-DD date required'});}
 try{
  const {rows:[row]}=await require('../config/db').query('SELECT report_date,captured_at,payload FROM daily_control_room_snapshots WHERE report_date=$1',[date]);
  res.set('Cache-Control','no-store');
  return res.json({snapshot:row||null});
 }catch(e){console.error('daily snapshot read failed',e);return res.status(503).json({error:'Daily close archive unavailable'});}
}
module.exports={captureDailyClose,getDailyClose};
