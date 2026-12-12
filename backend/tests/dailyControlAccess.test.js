'use strict';
const request = require('supertest');
const {makeApp,authHeader,dbMock}=require('./setup');
const app=makeApp(['/api/dashboard',require('../routes/dashboard')]);
beforeEach(()=>dbMock.reset());
test('MD can load empty daily reporting without invented figures',async()=>{
 dbMock.respond([],[],[]);
 const r=await request(app).get('/api/dashboard/daily-control-room?from=2026-01-01&to=2026-01-01').set(authHeader('md'));
 expect(r.status).toBe(200);
 expect(r.body.totals.recorded).toBe(0);
 expect(r.body.totals.unpriced).toBe(0);
});
test('MD can read absent daily close',async()=>{
 dbMock.respond([]);
 const r=await request(app).get('/api/dashboard/daily-close?date=2026-01-01').set(authHeader('md'));
 expect(r.status).toBe(200);
 expect(r.body.snapshot).toBeNull();
});
test.each(['accountant','coordinator','guest','hod'])('%s cannot access MD reports',async role=>{
 for(const path of ['/api/dashboard/daily-control-room','/api/dashboard/daily-close?date=2026-01-01']){
  const r=await request(app).get(path).set(authHeader(role));
  expect(r.status).toBe(403);
 }
});
