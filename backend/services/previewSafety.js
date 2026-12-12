'use strict';
const reads=new Set(['/','/po-spend','/productions','/cost-summary','/weekly-pl','/labour-costs','/crew-headcount','/forecast-variance','/production-pl','/workforce-comparison','/daily-control-room','/daily-close','/accountant-overview','/coordinator-overview']);
function validatePreviewEnvironment(env){
 if(env.THEOFFICE_PREVIEW!=='true')throw Error('Explicit preview mode required');
 let u;try{u=new URL(env.DATABASE_URL||'')}catch{throw Error('Dedicated preview database URL required')}
 if(!['postgres:','postgresql:'].includes(u.protocol)||u.pathname!=='/theoffice_preview'||!u.username||!u.password||!u.hostname)throw Error('Dedicated theoffice_preview database required');
 if(!env.JWT_SECRET||env.JWT_SECRET.length<32||!env.ENCRYPTION_KEY||!/^[0-9a-f]{64}$/i.test(env.ENCRYPTION_KEY))throw Error('Dedicated preview secrets required');
 if(Object.keys(env).some(k=>/^(AWS_|XERO_|SMTP_|SES_|S3_)/i.test(k)&&Boolean(env[k])))throw Error('External integration variables prohibited');
 let origin;try{origin=new URL(env.CLIENT_URL||'')}catch{throw Error('Exact preview origin required')}
 if(origin.protocol!=='https:'||origin.origin!==env.CLIENT_URL||origin.hostname==='constructscenery.co.uk'||origin.hostname.endsWith('.constructscenery.co.uk'))throw Error('Dedicated HTTPS preview origin outside production domain required');
 return {origin:origin.origin};
}
const previewAuthAllowed=(method,path)=>method==='GET'&&path==='/me'||method==='POST'&&['/login','/logout','/refresh'].includes(path);
const previewDashboardAllowed=(method,path)=>method==='GET'&&reads.has(path);
module.exports={validatePreviewEnvironment,previewAuthAllowed,previewDashboardAllowed};
