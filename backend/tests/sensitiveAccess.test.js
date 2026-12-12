'use strict';
const request=require('supertest');
const {makeApp,authHeader,dbMock}=require('./setup');
jest.mock('../services/dataSyncService',()=>({
 executeDataSync:jest.fn(),getSyncHistory:jest.fn(),getSyncStatus:jest.fn(),
 streamSyncFile:jest.fn(async(id,res)=>res.status(200).send('synthetic-export'))
}));
const {streamSyncFile}=require('../services/dataSyncService');
const app=makeApp(['/api/it-resources',require('../routes/itResources')],['/api/data-sync',require('../routes/dataSync')]);
beforeEach(()=>{dbMock.reset();streamSyncFile.mockClear();});
test.each(['guest','hod'])('%s cannot retrieve sensitive credentials or export',async role=>{
 for(const path of ['/api/it-resources/example/credentials','/api/data-sync/download/example']){
  const r=await request(app).get(path).set(authHeader(role));
  expect(r.status).toBe(403);
 }
 expect(dbMock.queries).toHaveLength(0);
 expect(streamSyncFile).not.toHaveBeenCalled();
});
test('unauthenticated requests are denied',async()=>{
 for(const path of ['/api/it-resources/example/credentials','/api/data-sync/download/example']){
  expect((await request(app).get(path)).status).toBe(401);
 }
 expect(dbMock.queries).toHaveLength(0);
 expect(streamSyncFile).not.toHaveBeenCalled();
});
test.each(['md','accountant','coordinator'])('%s retains existing staff access without cache',async role=>{
 dbMock.respond([{credentials:'enc(synthetic-only)'}]);
 const r=await request(app).get('/api/it-resources/example/credentials').set(authHeader(role));
 expect(r.status).toBe(200);
 expect(r.body.credentials).toBe('synthetic-only');
 expect(r.headers['cache-control']).toContain('no-store');
 const b=await request(app).get('/api/data-sync/download/example').set(authHeader(role));
 expect(b.status).toBe(200);
 expect(b.headers['cache-control']).toContain('no-store');
});
