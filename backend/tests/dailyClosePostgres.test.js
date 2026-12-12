'use strict';
// Real PostgreSQL archive integration; financial source reads are synthetic.
jest.mock('../services/dailyControlRoom',()=>({ukToday:now=>now.toISOString().slice(0,10),loadDaily:jest.fn()}));
jest.mock('../services/liveCostService',()=>({buildProductionPL:jest.fn(async()=>[]),sumPL:()=>({})}));
const {Pool}=require('pg');
const ts=require('typescript');
const fs=require('fs');
const path=require('path');
const {captureDailyClose}=require('../services/dailyCloseService');
const {loadDaily}=require('../services/dailyControlRoom');
const enabled=process.env.V08_ARCHIVE_PG_TEST==='1';
(enabled?describe:describe.skip)('disposable PostgreSQL daily archive',()=>{
 let pool;
 const now=new Date('2026-12-11T23:55:00Z');
 beforeAll(async()=>{
  // Never accept an externally supplied connection string.
  pool=new Pool({host:'127.0.0.1',port:55432,user:'archive_ci',password:'archive_ci',database:'archive_ci',connectionTimeoutMillis:3000,statement_timeout:5000});
  const source=fs.readFileSync(path.join(__dirname,'../src/migrations/1797000000000-DailyControlRoomSnapshots.ts'),'utf8');
  const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const migration={exports:{}};
  new Function('module','exports','require',compiled)(migration,migration.exports,require);
  await new migration.exports.DailyControlRoomSnapshots1797000000000().up(pool);
  await pool.query('CREATE TABLE productions (id integer,name text,production_code text,status text,contract_type text)');
 });
 afterAll(async()=>{if(pool)await pool.end();});
 test('concurrent capture, immutable archive, retry and rollback',async()=>{
  let arrivals=0, unblock;
  const barrier=new Promise(resolve=>{unblock=resolve;});
  loadDaily.mockImplementation(async client=>{
   const {rows}=await client.query('SHOW transaction_isolation');
   expect(rows[0].transaction_isolation).toBe('repeatable read');
   if(++arrivals===2)unblock();
   await barrier;
   return {totals:{labour:250}};
  });
  const results=await Promise.all([captureDailyClose(pool,now),captureDailyClose(pool,now)]);
  expect(results.map(x=>x.created).sort()).toEqual([false,true]);
  const read=()=>pool.query('SELECT * FROM daily_control_room_snapshots');
  const original=(await read()).rows;
  expect(original).toHaveLength(1);
  expect(original[0].payload.daily.totals.labour).toBe(250);
  await expect(pool.query("UPDATE daily_control_room_snapshots SET payload='{}'")).rejects.toThrow('append-only');
  await expect(pool.query('DELETE FROM daily_control_room_snapshots')).rejects.toThrow('append-only');
  loadDaily.mockClear();
  loadDaily.mockRejectedValue(new Error('synthetic source failure'));
  await expect(captureDailyClose(pool,now)).resolves.toEqual({date:'2026-12-11',created:false});
  expect(loadDaily).not.toHaveBeenCalled();
  const next=new Date('2026-12-12T23:55:00Z');
  await expect(captureDailyClose(pool,next)).rejects.toThrow('synthetic source failure');
  expect((await read()).rows).toEqual(original);
  loadDaily.mockResolvedValue({totals:{labour:300}});
  await expect(captureDailyClose(pool,next)).resolves.toEqual({date:'2026-12-12',created:true});
  expect((await read()).rows).toHaveLength(2);
 },20000);
});
