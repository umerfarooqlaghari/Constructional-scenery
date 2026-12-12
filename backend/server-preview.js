'use strict';
// Dashboard-only preview; never imports the operational server, starts schedulers or runs migrations.
require('dotenv').config();
const {validatePreviewEnvironment,previewAuthAllowed,previewDashboardAllowed}=require('./services/previewSafety');
async function startPreview(){
 const {origin}=validatePreviewEnvironment(process.env);
 const db=require('./config/db');
 const {rows:[marker]}=await db.query("SELECT current_database() AS database_name, purpose FROM theoffice_preview_guard WHERE id=1");
 if(marker?.database_name!=='theoffice_preview'||marker?.purpose!=='synthetic-dashboard-preview')throw Error('Synthetic preview marker missing');
 const express=require('express'),cors=require('cors');
 const {authenticate}=require('./Middleware/auth'),{checkPolicy}=require('./Middleware/roleCheck');
 const app=express();
 app.disable('x-powered-by');
 app.use(cors({origin:(value,cb)=>cb(null,!value||value===origin),credentials:true,methods:['GET','POST','OPTIONS'],allowedHeaders:['Content-Type','Authorization']}));
 app.use(express.json({limit:'1mb'}));
 app.use((req,res,next)=>{res.set('Cache-Control','private, no-store');res.set('X-Robots-Tag','noindex, nofollow');next()});
 app.get('/',(_req,res)=>res.json({status:'running',environment:'synthetic-read-only-dashboard-preview'}));
 const guard=allow=>(req,res,next)=>allow(req.method,req.path)?next():res.status(403).json({error:'Not available in read-only dashboard preview'});
 app.use('/api/auth',guard(previewAuthAllowed),require('./routes/auth'));
 app.use('/api/dashboard',guard(previewDashboardAllowed),authenticate,checkPolicy,require('./routes/dashboard'));
 app.use((_req,res)=>res.status(403).json({error:'Not available in read-only dashboard preview'}));
 app.listen(process.env.PORT||5000,'0.0.0.0',()=>console.log('Synthetic dashboard preview ready'));
}
startPreview().catch(()=>{console.error('Preview startup refused: verify isolated configuration and synthetic database marker');process.exit(1)});
