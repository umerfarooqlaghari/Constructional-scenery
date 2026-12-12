'use strict';
const { pence, withholding } = require('./financialMath');
// Reject stale, duplicate or incomplete draft snapshots before any cost is booked.
function reconcilePayRun(timesheets, items) {
 if (!timesheets.length || timesheets.length !== items.length) return false;
 const byId=new Map(items.map(i=>[i.timesheet_id,i]));
 if(byId.size!==items.length||new Set(timesheets.map(t=>t.id)).size!==timesheets.length)return false;
 try {
  return timesheets.every(t=>{
   const i=byId.get(t.id);
   if(!i||t.status!=='finalised'||i.crew_member_id!==t.crew_member_id)return false;
   const gross=pence(t.grand_total),net=pence(t.gross_total),vat=pence(t.vat);
   const rate=t.employment_status==='paye'?(t.paye_withholding_rate||0):0;
   const deducted=pence(withholding(t.grand_total,rate));
   return gross>=0&&net+vat===gross&&i.employment_type===t.employment_status&&pence(i.gross_amount)===gross&&pence(i.withholding_amount)===deducted&&pence(i.net_amount)===gross-deducted;
  });
 } catch {return false;}
}
module.exports={reconcilePayRun};
