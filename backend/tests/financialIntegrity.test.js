'use strict';
jest.mock('../config/db', () => ({}));
const math = require('../services/financialMath');
const ts = require('../services/timesheetCalc');
const percent = require('../services/percentometerCalc');
const { calcHireItem } = require('../services/costReportService');
describe('V0.8 independent financial regression checks', () => {
  test('PO rejects inconsistent figures; accepts explicit zero VAT', () => {
    expect(() => math.poAmounts('10000','2000','13000')).toThrow();
    expect(math.poAmounts('10000','2000','12000')).toEqual({net:10000,vat:2000,gross:12000});
    expect(math.poAmounts('100', '0')).toEqual({net:100,vat:0,gross:100});
  });
  test('payroll half penny rounds up, exactly', () => {
    for (let p=1; p<=100000; p++) {
      if (math.pence(math.withholding(p/100,15)) !== Math.floor((p*15+50)/100)) throw new Error('PAYE mismatch at pence '+p);
    }
  });
  test('timesheet net + VAT + component arithmetic', () => {
    for (const rate of [155.55,200,237.19,300,351.25,425.75])
      for (const ot of [24.56,31.37,42.5,59.07,63.25])
        for (let q=0;q<=32;q++) {
          const rows=ts.normaliseEntries('t',[{day_of_week:'Monday',full_day_worked:true,overtime_hours:q/4,meal_lunch:true,travel:17.36}]);
          const t=ts.computeTotals(rows,{dailyRate:rate,otRate:ot},{employment_status:'self_employed',vat_registration_number:'TEST'});
          const expectedNet=Math.round(rate*100)+Math.floor((q*Math.round(ot*100)+2)/4)+2736;
          const expectedVat=Math.floor((expectedNet+2)/5);
          if (math.pence(t.gross_total)!==expectedNet || math.pence(t.vat)!==expectedVat || math.pence(t.grand_total)!==expectedNet+expectedVat) throw new Error('Timesheet mismatch '+JSON.stringify(t));
        }
  });
  test('Percentometer always reconciles and preserves anchor', () => {
    for(let i=1;i<=1000;i++) for(const atl of [0,10,25,37.5,50,90]){
      const cost=i*137.19;
      const result=percent.calculate({knownCost:cost,ratios:percent.DEFAULT_RATIOS,atlPct:atl});
      if(result.error || result.breakdown.reduce((s,r)=>s+math.pence(r.estimated_value),0)!==math.pence(result.total_estimated_job_cost) || math.pence(result.breakdown[0].estimated_value)!==math.pence(cost)) throw new Error('Percentometer mismatch '+JSON.stringify(result));
    }
    const invalid=percent.DEFAULT_RATIOS.map((r,i)=>({...r,percentage:r.percentage+(i===1?.004:0)}));
    expect(percent.calculate({knownCost:315000,ratios:invalid,atlPct:25})).toHaveProperty('error');
  });
  test('hire snapshot stops at requested date or return date', () => {
    const item={hire_start_date:'2026-09-01',return_date:'2026-10-27',weekly_hire_rate:500};
    expect(calcHireItem(item,'2026-09-15').total_cost).toBe(1000);
    expect(calcHireItem(item,'2026-11-01').total_cost).toBe(4000);
    expect(calcHireItem(item,'2026-08-31').total_cost).toBe(0);
    expect(calcHireItem({...item,return_date:null},'2026-09-15').total_cost).toBe(1000);
  });
});
