'use strict';
const {validatePreviewEnvironment,previewAuthAllowed,previewDashboardAllowed}=require('../services/previewSafety');
const valid={THEOFFICE_PREVIEW:'true',DATABASE_URL:'postgres://demo:demo@preview.invalid/theoffice_preview',JWT_SECRET:'synthetic-test-only-'.repeat(3),ENCRYPTION_KEY:'a'.repeat(64),CLIENT_URL:'https://theoffice-preview.example.invalid'};
test('dedicated database and origin required',()=>expect(validatePreviewEnvironment(valid)).toEqual({origin:valid.CLIENT_URL}));
test.each([{THEOFFICE_PREVIEW:'false'},{DATABASE_URL:'postgres://a:b@live.invalid/production'},{DATABASE_URL:''},{JWT_SECRET:'short'},{ENCRYPTION_KEY:'bad'},{CLIENT_URL:'https://database.constructscenery.co.uk'},{CLIENT_URL:'*'},{AWS_ACCESS_KEY_ID:'x'},{XERO_CLIENT_SECRET:'x'}])('rejects unsafe config %j',patch=>expect(()=>validatePreviewEnvironment({...valid,...patch})).toThrow());
test('only dashboard reads and session auth are permitted',()=>{
 expect(previewDashboardAllowed('GET','/daily-control-room')).toBe(true);
 expect(previewDashboardAllowed('GET','/production-pl')).toBe(true);
 expect(previewDashboardAllowed('POST','/daily-close')).toBe(false);
 expect(previewDashboardAllowed('GET','/unknown')).toBe(false);
 expect(previewAuthAllowed('POST','/login')).toBe(true);
 expect(previewAuthAllowed('POST','/signup')).toBe(false);
 expect(previewAuthAllowed('POST','/forgot-password')).toBe(false);
 expect(previewAuthAllowed('PATCH','/profile')).toBe(false);
});
