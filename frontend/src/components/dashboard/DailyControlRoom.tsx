'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { dailyControlRoomApi, type DailyControlRoomResponse } from '@/lib/api';

const ukDate=()=>{
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
};
const shift=(d:string,n:number)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const money=(n:number)=>n.toLocaleString('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:2});
type Period='Today'|'Yesterday'|'Week'|'Month'|'Date';
export default function DailyControlRoom({refreshKey=0}:{refreshKey?:number}){
 const [today,setToday]=useState(ukDate);
 const [period,setPeriod]=useState<Period>('Today');
 const [date,setDate]=useState(today);
 const [data,setData]=useState<DailyControlRoomResponse|null>(null);
 const [error,setError]=useState('');
 const [tick,setTick]=useState(0);
 const [view,setView]=useState<'Productions'|'Departments'|'Trend'>('Productions');
 const to=period==='Yesterday'?shift(today,-1):period==='Date'?date:today;
 const from=period==='Week'?shift(today,-((new Date(today+'T00:00:00Z').getUTCDay()+6)%7)):period==='Month'?today.slice(0,8)+'01':to;
 useEffect(()=>{const id=window.setInterval(()=>{setToday(ukDate());setTick(t=>t+1);},60000);return()=>window.clearInterval(id);},[]);
 useEffect(()=>{
  let active=true;
  setError('');
  dailyControlRoomApi.get(from,to).then(d=>{if(active)setData(d);}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Unable to refresh');});
  return()=>{active=false;};
 },[from,to,tick,refreshKey]);
 const shown=data?.from===from&&data?.to===to?data:null;
 const t=shown?.totals;
 const incomplete=!!t&&(t.unrecorded>0||t.unpriced>0||t.duplicate>0||t.recorded===0);
 const max=Math.max(1,...(shown?.days.map(d=>d.labour+d.po_total)??[]));
 const dateLabel=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/London'});
 const hasLabour=!!t&&t.recorded>0&&t.unpriced<t.recorded;
 const shortMoney=(n:number)=>n.toLocaleString('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0});
 return <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
  <div className="p-4 md:p-5 border-b border-slate-100 flex flex-wrap justify-between gap-3">
   <div><h2 className="text-slate-900 font-semibold text-base">Daily production control room</h2><p className="text-xs text-slate-500">UK dates · ex VAT · current records, not cash paid</p></div>
   <button type="button" onClick={()=>setTick(x=>x+1)} className="flex min-h-11 items-center gap-2 px-3 text-sm font-semibold text-[#69466F] focus-visible:outline focus-visible:outline-[#69466F]"><RefreshCw size={14}/> Refresh</button>
   <div className="w-full flex flex-wrap gap-2 items-center">
    {(['Today','Yesterday','Week','Month','Date'] as Period[]).map(p=><button key={p} type="button" aria-pressed={period===p} onClick={()=>setPeriod(p)} className={'min-h-11 px-3 py-2 rounded-lg text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#69466F] '+(period===p?'bg-slate-900 text-white':'bg-slate-100 text-slate-600')}>{p}</button>)}
    {period==='Date'&&<input aria-label="Report date" type="date" max={today} value={date} onChange={e=>{if(e.target.value&&e.target.value<=today)setDate(e.target.value)}} className="border rounded-lg p-2 text-sm"/>}
    <span className="text-xs text-slate-500">{from===to?dateLabel(from):dateLabel(from)+' – '+dateLabel(to)}</span>
   </div>
  </div>
  {error&&<p role="alert" className="p-3 text-sm bg-amber-50 text-amber-900">{shown?'Refresh failed; showing last successful figures. ':'No report available. '}{error}</p>}
  {!shown&&!error&&<p role="status" className="p-5 text-sm text-slate-500">Loading selected period…</p>}
  {shown&&t&&<>
   <p role="status" className="px-4 pt-3 text-xs text-slate-500">Updated {new Date(shown.generated_at).toLocaleString('en-GB',{timeZone:'Europe/London'})} UK · refresh every minute</p>
   {incomplete&&<div className="mx-4 mt-3 p-3 bg-amber-50 text-amber-900 rounded-lg text-sm flex flex-wrap items-center justify-between gap-2"><p>Partial data: {t.unrecorded} unmarked roster-days, {t.unpriced} unpriced records, {t.duplicate} duplicate crew-days excluded. Unmarked can include days off; missing is not zero cost.</p><div className="flex flex-wrap gap-3">{t.unrecorded>0&&<Link className="min-h-11 flex items-center underline font-semibold" href="/attendance">Review attendance ↗</Link>}{t.unpriced>0&&<Link className="min-h-11 flex items-center underline font-semibold" href="/settings/rate-card">Review rates ↗</Link>}{t.duplicate>0&&<Link className="min-h-11 flex items-center underline font-semibold" href="/timesheets">Review timesheets ↗</Link>}</div></div>}
   <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 p-4">
    {[
     [from===to?'Crew on site (recorded)':'Unique crew (recorded)',t.recorded?String(t.headcount):'—',t.crew_days+' crew-days'],
     ['Labour captured',hasLabour?shortMoney(t.labour):'—',incomplete?'Partial data':'Ex VAT'],
     ['PO commitments',shortMoney(t.po_total),'Order date · ex VAT'],
     ['Captured cost + commitments',hasLabour?shortMoney(t.labour+t.po_total):'—',incomplete?'Partial data · not cash paid':'Not cash paid'],
    ].map(([label,value,detail])=><div key={label} className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-3 md:p-4"><p className="text-xs md:text-sm font-medium text-slate-600">{label}</p><p className="text-xl md:text-3xl font-bold tracking-tight tabular-nums text-slate-900 break-words">{value}</p><p className="mt-1 text-xs text-slate-600">{detail}</p></div>)}
   </div>
   <details className="mx-4 mb-4 rounded-lg border border-slate-200">
    <summary className="cursor-pointer min-h-11 p-3 text-sm font-medium text-slate-700">Financial detail and reporting basis</summary>
    <dl className="grid grid-cols-2 gap-3 p-3 text-sm border-t border-slate-100">
     {[['Provisional attendance',t.provisional_labour],['Verified daily labour',t.verified_labour],['Approved POs',t.po_approved],['Other live PO commitments',t.po_pending]].map(([label,value])=><div key={String(label)}><dt className="text-xs text-slate-600">{label}</dt><dd className="font-semibold tabular-nums">{money(Number(value))}</dd></div>)}
    </dl><p className="p-3 text-xs text-slate-600">Daily labour is reconstructed from entries and rates, not booked payroll. POs use order date and current status. Historical selections reconstruct current records, not a frozen closing ledger.</p>
   </details>
   <div className="flex flex-wrap gap-2 px-4 pb-3" role="group" aria-label="Daily report breakdown">
    {(['Productions','Departments','Trend'] as const).map(v=><button key={v} type="button" aria-pressed={view===v} onClick={()=>setView(v)} className={'min-h-11 px-4 rounded-lg text-sm font-medium focus-visible:outline focus-visible:outline-[#69466F] '+(view===v?'bg-slate-900 text-white':'bg-slate-100 text-slate-700')}>{v}</button>)}
   </div>
   {view==='Departments'&&<div className="border-t border-slate-100 p-4"><h3 className="text-sm font-semibold mb-3">Workforce and costs by department</h3>
    {shown.departments.length===0&&<p className="text-xs text-slate-500">No recorded departments in this period.</p>}
    <div className="space-y-2">{shown.departments.map(d=><div key={d.id} className="grid grid-cols-[1fr_auto_auto] gap-3 text-xs items-center"><div><p className="font-medium">{d.name}</p><div className="h-2 mt-1 bg-slate-100 rounded"><div className="h-2 rounded bg-[#69466F]" style={{width:(100*d.crew_days/Math.max(1,t.crew_days))+'%'}}/></div></div><span>{d.headcount} crew / {d.crew_days} days</span><span>{money(d.labour)}</span></div>)}</div>
   </div>}
   {view==='Productions'&&<div className="border-t border-slate-100 p-4"><h3 className="text-sm font-semibold mb-3">Production breakdown</h3><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.productions.map(p=><div key={p.id} className="rounded-lg border border-slate-200 p-3">
    <Link className="flex min-h-11 items-center text-sm font-semibold text-[#69466F] focus-visible:outline focus-visible:outline-[#69466F]" href={'/productions/'+p.id}>{p.name} <span aria-hidden="true" className="ml-auto">↗</span></Link>
    <dl className="grid grid-cols-2 gap-2 text-sm"><div><dt className="text-xs text-slate-600">Crew recorded</dt><dd className="font-bold">{p.recorded?p.headcount:'—'}</dd></div><div><dt className="text-xs text-slate-600">Crew-days</dt><dd className="font-bold">{p.recorded?p.crew_days:'—'}</dd></div><div><dt className="text-xs text-slate-600">Labour</dt><dd className="font-bold tabular-nums">{p.recorded&&p.unpriced<p.recorded?money(p.labour):'—'}</dd></div><div><dt className="text-xs text-slate-600">POs</dt><dd className="font-bold tabular-nums">{money(p.po_total)}</dd></div></dl>
    {(p.unrecorded>0||p.unpriced>0||p.duplicate>0)&&<p className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">{p.unrecorded} unmarked · {p.unpriced} unpriced · {p.duplicate} duplicates</p>}
    </div>)}</div><p className="text-xs text-slate-500 mt-2">A person on multiple productions counts once in the company headcount; production headcounts may not add up.</p></div>}
   {view==='Trend'&&<div className="border-t border-slate-100 p-4"><h3 className="text-sm font-semibold mb-3">Daily cost trend</h3><div className="space-y-2">{shown.days.map(d=><div key={d.date} className="grid grid-cols-[72px_1fr_auto] gap-2 items-center text-xs"><span>{d.date.slice(5)}</span><div className="flex h-3 rounded bg-slate-100 overflow-hidden"><div title={'Labour '+money(d.labour)} className="bg-[#69466F]" style={{width:100*d.labour/max+'%'}}/><div title={'POs '+money(d.po_total)} className="bg-amber-500" style={{width:100*d.po_total/max+'%'}}/></div><span>{money(d.labour+d.po_total)}</span></div>)}</div><p className="text-xs mt-2 text-slate-500">Purple: labour · amber: POs · combined captured value, not cash paid.</p></div>}
  </>}
 </section>;
}
