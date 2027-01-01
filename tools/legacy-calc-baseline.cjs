'use strict';

// New Zealand IRD 2025-2026 constants
const GST_RATE = 0.15;
const GST_EXTRACTION_NUM = 3;
const GST_EXTRACTION_DEN = 23;
const GST_REG_THRESHOLD = 60000;
const GST_NEAR_THRESHOLD = 50000;

const PROV_RIT_THRESHOLD = 5000;
const PROV_UPLIFT_STD = 0.05;
const PROV_UPLIFT_PRIOR2 = 0.10;
const PROV_SAFE_HARBOUR_RIT = 60000;

function roundCents(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function clampMoney(value, max = 100000000) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(max, roundCents(n));
}

function computeGst(amount, direction = 'inclToExcl') {
  const safe = clampMoney(amount);
  const mode = direction === 'exclToIncl' ? 'exclToIncl' : 'inclToExcl';
  let excl = 0;
  let gst = 0;
  let incl = 0;
  if (mode === 'inclToExcl') {
    incl = safe;
    gst = roundCents((incl * GST_EXTRACTION_NUM) / GST_EXTRACTION_DEN);
    excl = roundCents(incl - gst);
  } else {
    excl = safe;
    gst = roundCents(excl * GST_RATE);
    incl = roundCents(excl + gst);
  }
  return {
    direction: mode,
    excl,
    gst,
    incl,
    rateLabel: mode === 'inclToExcl' ? '3/23' : '15%'
  };
}

function computeGstThreshold(turnover12m) {
  const turnover = clampMoney(turnover12m);
  const remaining = roundCents(Math.max(0, GST_REG_THRESHOLD - turnover));
  const excess = roundCents(Math.max(0, turnover - GST_REG_THRESHOLD));
  const pct = Math.round((turnover / GST_REG_THRESHOLD) * 1000) / 10;
  const barRatio = Math.max(0, Math.min(1, turnover / GST_REG_THRESHOLD));
  let status = 'voluntary';
  if (turnover >= GST_REG_THRESHOLD) status = 'compulsory';
  else if (turnover >= GST_NEAR_THRESHOLD) status = 'approaching';
  return {
    turnover,
    threshold: GST_REG_THRESHOLD,
    nearThreshold: GST_NEAR_THRESHOLD,
    remaining,
    excess,
    pct,
    barRatio,
    status
  };
}

function computeProvisionalTax(options = {}) {
  const rit = clampMoney(options.prevRit);
  const upliftMode = options.upliftMode === 'prior2yr10' ? 'prior2yr10' : 'standard5';
  const gstFrequency = options.gstFrequency === 'sixMonthly2' ? 'sixMonthly2' : 'standard3';
  const required = rit > PROV_RIT_THRESHOLD;
  const upliftRate = upliftMode === 'prior2yr10' ? PROV_UPLIFT_PRIOR2 : PROV_UPLIFT_STD;
  const totalProv = required ? roundCents(rit * (1 + upliftRate)) : 0;
  const upliftAmount = required ? roundCents(totalProv - rit) : 0;

  const dates = gstFrequency === 'sixMonthly2'
    ? ['28 Oct', '7 May']
    : ['28 Aug', '15 Jan', '7 May'];
  const count = dates.length;
  const totalCents = Math.round(totalProv * 100);
  const baseCents = Math.floor(totalCents / count);
  let assigned = 0;

  const instalments = dates.map((date, idx) => {
    const cents = required
      ? (idx === count - 1 ? totalCents - assigned : baseCents)
      : 0;
    assigned += cents;
    const sharePct = count === 2
      ? (idx === 0 ? '50%' : '100%')
      : (idx === 0 ? '33.3%' : idx === 1 ? '66.7%' : '100%');
    return {
      index: idx + 1,
      date,
      amount: cents / 100,
      cumulativePct: sharePct
    };
  });

  return {
    rit,
    threshold: PROV_RIT_THRESHOLD,
    safeHarbourThreshold: PROV_SAFE_HARBOUR_RIT,
    required,
    upliftMode,
    upliftRate,
    upliftAmount,
    totalProv,
    perInstalment: instalments[0]?.amount ?? 0,
    instalmentCount: count,
    gstFrequency,
    instalments,
    safeHarbourEligible: rit < PROV_SAFE_HARBOUR_RIT,
    headroomTo5k: required ? 0 : roundCents(PROV_RIT_THRESHOLD - rit),
    over5kBy: required ? roundCents(rit - PROV_RIT_THRESHOLD) : 0,
    status: required ? 'required' : 'exempt'
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    GST_RATE,
    GST_EXTRACTION_NUM,
    GST_EXTRACTION_DEN,
    GST_REG_THRESHOLD,
    GST_NEAR_THRESHOLD,
    PROV_RIT_THRESHOLD,
    PROV_UPLIFT_STD,
    PROV_UPLIFT_PRIOR2,
    PROV_SAFE_HARBOUR_RIT,
    roundCents,
    clampMoney,
    computeGst,
    computeGstThreshold,
    computeProvisionalTax
  };
}
