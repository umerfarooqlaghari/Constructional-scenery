/**
 * FB-07 / ADR-09 — The Percentometer, exactly as Ben's "Percentometer FINAL.xlsx":
 *
 *   Carpenters cost (£)        = Σ weekly rate × number of carpenters × weeks   (or typed directly)
 *   ATL                        = construction above-the-line fixed costs, % of total (default 25)
 *   Estimated total cost (£)   = carpenters cost ÷ (carpenter base share × (1 − ATL))
 *   Each department line       = total × base share × (1 − ATL)
 *   "Above-the-line fixed costs" line = total × ATL
 *   → the lines sum to the total, and the carpenters line equals the carpenters cost.
 *
 * Shared by the calculator (/api/forecasting/percentometer/calculate and /api/percentometer/calculate)
 * and saved scenarios (forecasts.percentometer_total), so they can never disagree (fixes F-B).
 */
const db = require('../config/db');
const { pence, pounds } = require('./financialMath');

const DEFAULT_ATL_PCT = 25;
const ATL_SETTING_KEY = 'percentometer_atl_pct';
const ATL_COST_TYPE   = 'Above-the-line fixed costs';
const KNOWN_COST_TYPE = 'Carpenters';

const DEFAULT_RATIOS = [
  { cost_type: 'Carpenters',  percentage: 0.42 },
  { cost_type: 'Painters',    percentage: 0.18 },
  { cost_type: 'Stagehands',  percentage: 0.09 },
  { cost_type: 'Riggers',     percentage: 0.06 },
  { cost_type: 'Timber',      percentage: 0.09 },
  { cost_type: 'Plasterwork', percentage: 0.06 },
  { cost_type: 'Misc',        percentage: 0.03 },
  { cost_type: 'Sculptors',   percentage: 0.02 },
  { cost_type: 'Metalwork',   percentage: 0.02 },
  { cost_type: 'Paint',       percentage: 0.02 },
  { cost_type: 'Glass',       percentage: 0.01 },
];

const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/** A valid ATL % is 0 ≤ x < 100 (100% would leave nothing for departments). */
const parseAtlPct = (value) => {
  const n = typeof value === 'number' ? value : parseFloat(value);
  return Number.isFinite(n) && n >= 0 && n < 100 ? n : null;
};

/**
 * Active ratios only (F-A: historical versions have effective_to set). Falls back to the defaults.
 * One query that works with or without effective_to: deployed databases don't have the column
 * (migration 1786720649585), and a failing query would abort the caller's transaction.
 */
const getActiveRatios = async (client = db) => {
  const { rows } = await client.query('SELECT * FROM percentometer_ratios ORDER BY percentage DESC, cost_type');
  const active = rows.filter(r => r.effective_to == null);
  return active.length ? active : DEFAULT_RATIOS;
};

const getAtlPct = async (client = db) => {
  const { rows: [row] } = await client.query('SELECT value FROM app_settings WHERE key = $1', [ATL_SETTING_KEY]);
  const parsed = row ? parseAtlPct(row.value) : null;
  return parsed == null ? DEFAULT_ATL_PCT : parsed;
};

/**
 * Carpenter cost from builder rows [{ grade, weekly_rate, headcount, weeks }].
 * Returns { total, rows } or { error }.
 */
const carpenterCostFromCrew = (crew) => {
  if (!Array.isArray(crew) || !crew.length) return { error: 'crew must be a non-empty array' };
  if (crew.length > 50) return { error: 'crew can have at most 50 rows' };
  const rows = [];
  for (const c of crew) {
    const rate = Number(c?.weekly_rate), head = Number(c?.headcount), weeks = Number(c?.weeks);
    if (![rate, head, weeks].every(v => Number.isFinite(v) && v >= 0))
      return { error: 'Each crew row needs a weekly_rate, headcount and weeks of 0 or more' };
    rows.push({ grade: String(c.grade || '').slice(0, 100), weekly_rate: rate, headcount: head, weeks, cost: r2(rate * head * weeks) });
  }
  return { total: r2(rows.reduce((s, r) => s + r.cost, 0)), rows };
};

/**
 * Pure calculation. ratios: [{ cost_type, percentage (0–1) }]; atlPct: 0–<100.
 * Returns { error } or the full breakdown.
 */
const calculate = ({ knownCost, knownCostType = KNOWN_COST_TYPE, ratios, atlPct }) => {
  const cost = Number(knownCost);
  if (!Number.isFinite(cost) || cost <= 0) return { error: 'known_cost must be a positive number' };
  const atl = parseAtlPct(atlPct);
  if (atl == null) return { error: 'atl_pct must be a number from 0 to less than 100' };
  if (!Array.isArray(ratios) || !ratios.length || ratios.some(r => !Number.isFinite(Number(r.percentage)) || Number(r.percentage) < 0 || Number(r.percentage) > 1) || new Set(ratios.map(r => r.cost_type)).size !== ratios.length || Math.abs(ratios.reduce((s, r) => s + Number(r.percentage), 0) - 1) > 1e-9) return { error: 'Active ratios must be unique and sum to exactly 100%' };
  const known = ratios.find(r => r.cost_type === knownCostType);
  if (!known) return { error: `Unknown cost type: ${knownCostType}` };
  const knownShare = parseFloat(known.percentage);
  if (!(knownShare > 0)) return { error: `${knownCostType} has no ratio to scale from` };

  const atlFraction = atl / 100;
  const knownPence = pence(cost);
  const total = pounds(knownPence) / (knownShare * (1 - atlFraction));
  if (!Number.isFinite(total) || total * 100 > Number.MAX_SAFE_INTEGER) return { error: 'Estimated total exceeds supported money range' };
  const breakdown = ratios.map(r => {
    const base  = parseFloat(r.percentage);
    const share = base * (1 - atlFraction);
    return {
      cost_type:        r.cost_type,
      base_percentage:  Number((base * 100).toFixed(4)),   // the stored ratio (e.g. 42)
      percentage:       Number((share * 100).toFixed(4)),  // share of the total after ATL (e.g. 31.5)
      estimated_value:  r2(total * share),
      is_atl:           false,
    };
  });
  if (atlFraction > 0) {
    breakdown.push({
      cost_type: ATL_COST_TYPE, base_percentage: null, percentage: atl, estimated_value: r2(total * atlFraction), is_atl: true,
    });
  }
  // Allocate residual pennies to non-anchor categories, prioritising largest rounding errors.
  // Preserve the known-cost line exactly and never display a negative allocation.
  const totalPence = pence(total);
  const anchor = breakdown.findIndex(r => r.cost_type === knownCostType && !r.is_atl);
  const allocated = breakdown.map((r, i) => i === anchor ? knownPence : pence(r.estimated_value));
  let residual = totalPence - allocated.reduce((a, b) => a + b, 0);
  const candidates = breakdown.map((r, i) => ({ i, error: total * (r.is_atl ? atlFraction : Number(ratios[i].percentage) * (1 - atlFraction)) * 100 - allocated[i] })).filter(x => x.i !== anchor);
  candidates.sort((a, b) => residual > 0 ? b.error - a.error || a.i - b.i : a.error - b.error || a.i - b.i);
  for (const { i } of candidates) {
    if (!residual) break;
    const step = Math.sign(residual);
    if (allocated[i] + step < 0) continue;
    allocated[i] += step;
    residual -= step;
  }
  if (residual) return { error: 'Cannot reconcile estimated breakdown to the penny' };
  breakdown.forEach((r, i) => { r.estimated_value = pounds(allocated[i]); });
  return {
    known_cost:               pounds(knownPence),
    known_cost_type:          knownCostType,
    atl_pct:                  atl,
    total_estimated_job_cost: pounds(totalPence),
    breakdown,
  };
};

/** Load active ratios + ATL setting and calculate (atlPctOverride wins when provided). */
const calculateFromDb = async ({ knownCost, knownCostType, atlPct }, client = db) => {
  const [ratios, storedAtl] = await Promise.all([getActiveRatios(client), atlPct == null ? getAtlPct(client) : null]);
  return calculate({ knownCost, knownCostType, ratios, atlPct: atlPct == null ? storedAtl : atlPct });
};

module.exports = {
  DEFAULT_ATL_PCT, ATL_SETTING_KEY, ATL_COST_TYPE, DEFAULT_RATIOS,
  parseAtlPct, getActiveRatios, getAtlPct, carpenterCostFromCrew, calculate, calculateFromDb,
};
