'use strict';
const {reconcilePayRun}=require('../services/payRunIntegrity');
const t={id:'a',crew_member_id:'c',status:'finalised',gross_total:'100.10',vat:'0',grand_total:'100.10',employment_status:'paye',paye_withholding_rate:'15'};
const i={timesheet_id:'a',crew_member_id:'c',employment_type:'paye',gross_amount:'100.10',withholding_amount:'15.02',net_amount:'85.08'};
test('valid snapshot reconciles',()=>expect(reconcilePayRun([t],[i])).toBe(true));
test.each([[{...t,grand_total:'101.10'},i],[{...t,status:'draft'},i],[t,{...i,net_amount:'85.09'}],[t,{...i,withholding_amount:'15.01'}],[t,{...i,crew_member_id:'other'}]])('rejects changed snapshot', (a,b)=>expect(reconcilePayRun([a],[b])).toBe(false));
test('rejects missing, extra and duplicated records',()=>{expect(reconcilePayRun([],[])).toBe(false);expect(reconcilePayRun([t],[])).toBe(false);expect(reconcilePayRun([t,t],[i,i])).toBe(false);});
