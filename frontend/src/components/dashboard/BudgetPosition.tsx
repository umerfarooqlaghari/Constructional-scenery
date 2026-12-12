'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { dashboardNewApi, type ProductionPLResponse } from '@/lib/api';

const gbp=(n:number)=>n.toLocaleString('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0});
const exact=(n:number)=>n.toLocaleString('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:2});
export default function BudgetPosition({refreshKey=0}:{refreshKey?:number}){
 const [data,setData]=useState<ProductionPLResponse|null>(null);
 const [error,setError]=useState(false);
 const [tick,setTick]=useState(0);
 useEffect(()=>{
  const id=window.setInterval(()=>setTick(x=>x+1),60000);
  return()=>window.clearInterval(id);
 },[]);
 useEffect(()=>{
  let active=true;
  dashboardNewApi.productionPL().then(r=>{if(active){setData(r);setError(false)}}).catch(()=>{if(active)setError(true)});
  return()=>{active=false};
 },[refreshKey,tick]);
 const rows=data?.productions??[];
 const budgeted=rows.filter(p=>p.budget_revenue!=null);
 const unbudgeted=rows.filter(p=>p.budget_revenue==null);
 return <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
  <header className="flex items-center justify-between gap-3 px-4 md:px-5 py-4 border-b border-slate-100">
   <div><h2 className="text-slate-900 font-semibold text-base">Current budget position</h2><p className="text-xs text-slate-500 mt-1">Active productions · ex VAT · independent of daily date filter</p></div>
   <Link href="/cost-report" className="min-h-11 flex items-center text-sm font-medium text-[#69466F] focus-visible:outline focus-visible:outline-2">Cost report ↗</Link>
  </header>
  {error&&<p role="alert" className="p-3 text-xs text-amber-900 bg-amber-50">{data?'Refresh failed; showing last successful position.':'Budget figures unavailable. No values assumed.'}</p>}
  {!data&&!error&&<p role="status" className="p-4 text-sm text-slate-500">Loading current budget position…</p>}
  {data&&<div className="p-4 md:p-5 space-y-4">
   {rows.length===0&&<p className="text-sm text-slate-500">No active productions returned.</p>}
   {rows.map(p=>{
    const cost=p.labour_charged+p.materials_charged;
    const budget=p.budget_revenue;
    const ratio=budget!=null&&budget>0?100*cost/budget:null;
    const remaining=budget==null?null:Math.round((budget-cost)*100)/100;
    return <div key={p.production_id} className="space-y-1.5">
     <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <Link className="text-sm font-semibold text-[#69466F] hover:underline min-h-8 flex items-center" href={'/productions/'+p.production_id}>{p.production_name}</Link>
      <span className="text-xs text-slate-600 tabular-nums" title={budget==null?exact(cost):exact(cost)+' / '+exact(budget)}>{gbp(cost)} / {budget==null?'No budget':gbp(budget)}</span>
     </div>
     {ratio!=null?<><div role="img" aria-label={'Captured costs '+Math.round(ratio)+' percent of budget'} className="h-2.5 rounded-full overflow-hidden bg-slate-100"><div className={'h-full rounded-full '+(ratio>100?'bg-red-600':ratio>=85?'bg-amber-500':'bg-[#69466F]')} style={{width:Math.max(0,Math.min(100,ratio))+'%'}}/></div><p className="flex justify-between gap-2 text-xs tabular-nums"><span className="text-slate-500">{Math.round(ratio)}% consumed</span><span className={(remaining??0)<0?'text-red-700 font-semibold':'text-slate-600'}>{(remaining??0)<0?gbp(-(remaining??0))+' over budget':gbp(remaining??0)+' remaining'}</span></p></>:<p className="text-xs text-amber-800">Budget absent or zero — percentage not available. <Link href={'/cost-report?production_id='+p.production_id} className="underline">Review budget</Link></p>}
    </div>;
   })}
   {budgeted.length>0&&<div className="border-t border-slate-100 pt-3 flex flex-wrap justify-between gap-2 items-center"><span className="text-sm font-medium text-slate-800">Remaining budget — budgeted jobs only</span><span className={'text-xl font-bold tabular-nums '+((data.totals.profit_loss??0)<0?'text-red-700':'text-slate-900')} title={data.totals.profit_loss==null?undefined:exact(data.totals.profit_loss)}>{data.totals.profit_loss==null?'—':gbp(data.totals.profit_loss)}</span></div>}
   {unbudgeted.length>0&&<p className="text-xs text-amber-800">{unbudgeted.length} unbudgeted production(s); their {gbp(unbudgeted.reduce((a,p)=>a+p.labour_charged+p.materials_charged,0))} captured costs are excluded from remaining budget.</p>}
   <p className="text-xs text-slate-500">Includes recorded labour (including drafts/attendance where applicable), PO commitments and hire. Excludes separately reported management costs. Not cash paid or forecast final profit. Updated {new Date(data.generated_at).toLocaleString('en-GB',{timeZone:'Europe/London'})} UK.</p>
  </div>}
 </section>
}
