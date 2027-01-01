'use strict';

// Thin adapter over compiled calculator-kit runtime (calc-kit.js + calc-descriptor.js).
// Single-repo self-contained (R236), classic-script browser & CommonJS compatible.
const _calcGlobal = typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this);
const _kit = (typeof module !== 'undefined' && module.exports)
  ? require('./calc-kit.js')
  : _calcGlobal.CalculatorKit;
const _descriptor = (typeof module !== 'undefined' && module.exports)
  ? require('./calc-descriptor.js')
  : _calcGlobal.CalculatorDescriptor;

const _engine = _kit.createCalculatorEngine(_descriptor);

// Explicit statutory metadata literal (kept in sync with calc-descriptor.js LAW_META).
const LAW_META = Object.freeze({
  region: 'NZ',
  jurisdiction: 'NZ-National',
  taxYear: 2026,
  effectiveFrom: '2026-04-01',
  effectiveTo: '2027-03-31',
  reviewDue: '2027-04-01',
  authority: 'Inland Revenue (IRD New Zealand) · GST Act 1985 s 51 & Income Tax Act 2007 Part RC',
  officialUrl: 'https://www.ird.govt.nz/gst/registering-for-gst',
  checkedAt: '2026-12-31',
  timeZone: 'Pacific/Auckland'
});

const GST_RATE = 0.15;
const GST_EXTRACTION_NUM = 3;
const GST_EXTRACTION_DEN = 23;
const GST_REG_THRESHOLD = 60000;
const GST_NEAR_THRESHOLD = 50000;

const PROV_RIT_THRESHOLD = 5000;
const PROV_UPLIFT_STD = 0.05;
const PROV_UPLIFT_PRIOR2 = 0.10;
const PROV_SAFE_HARBOUR_RIT = 60000;

const GST_AMOUNT_MAX_CENTS = 10000000000n; // NZ$100,000,000.00
const TURNOVER_MAX_CENTS = 50000000n;      // NZ$500,000.00
const RIT_MAX_CENTS = 50000000n;           // NZ$500,000.00

function _minorToNumber(minor) {
  return Number(_kit.formatMinorToDecimalString(minor, 2, '.'));
}

function _toMinorClamped(value, maxMajor = 100000000) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0n;
  const maxMinor = _kit.roundMajorNumberToMinorBigInt(maxMajor, 2, 'HALF_UP');
  const minor = _kit.roundMajorNumberToMinorBigInt(n, 2, 'HALF_UP');
  if (minor <= 0n) return 0n;
  return minor > maxMinor ? maxMinor : minor;
}

function _minorToMajorInputStr(minor) {
  return _kit.formatMinorToDecimalString(minor, 2, '.');
}

function roundCents(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return _minorToNumber(_kit.roundMajorNumberToMinorBigInt(n, 2, 'HALF_UP'));
}

function clampMoney(value, max = 100000000) {
  return _minorToNumber(_toMinorClamped(value, max));
}

function formatMinorNZD(minor) {
  return _kit.formatMinorCurrencyBigInt(minor, {
    digits: 2,
    decimal: '.',
    group: ',',
    symbol: '$',
    symbolPosition: 'prefix'
  });
}

function parseMoneyDraft(raw, maxMinorBigInt = GST_AMOUNT_MAX_CENTS) {
  const text = raw === undefined || raw === null ? '' : String(raw);
  return _kit.parseStrictInputNumber(text, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: true,
    allowSpaceGrouping: false,
    signed: false,
    min: 0n,
    max: maxMinorBigInt
  });
}

function checkLawReviewDue(now = new Date()) {
  return _kit.checkLawReviewDue(LAW_META, now);
}

function evaluateStrict(rawInputs, options) {
  return _engine.evaluate(rawInputs, options);
}

function computeGst(amount, direction = 'inclToExcl') {
  const mode = direction === 'exclToIncl' ? 'exclToIncl' : 'inclToExcl';
  const amountMinor = _toMinorClamped(amount, 100000000);
  const res = _engine.evaluate({
    amountNzd: _minorToMajorInputStr(amountMinor),
    mode: mode === 'exclToIncl' ? 'add_gst' : 'extract_gst',
    annualTurnoverNzd: '48000.00',
    priorYearRitNzd: '8000.00',
    gstFrequency: 'standard3',
    upliftMode: 'standard5'
  });
  const out = res.snapshot.outputs;
  return {
    direction: mode,
    excl: _minorToNumber(out.exclMinor),
    gst: _minorToNumber(out.gstMinor),
    incl: _minorToNumber(out.inclMinor),
    exclMinor: out.exclMinor,
    gstMinor: out.gstMinor,
    inclMinor: out.inclMinor,
    rateLabel: mode === 'inclToExcl' ? '3/23' : '15%'
  };
}

function computeGstThreshold(turnover12m) {
  const turnoverMinor = _toMinorClamped(turnover12m, 500000);
  const res = _engine.evaluate({
    amountNzd: '0.00',
    mode: 'extract_gst',
    annualTurnoverNzd: _minorToMajorInputStr(turnoverMinor),
    priorYearRitNzd: '0.00',
    gstFrequency: 'standard3',
    upliftMode: 'standard5'
  });
  const out = res.snapshot.outputs;
  let status = 'voluntary';
  if (out.gstRegMandatory) status = 'compulsory';
  else if (out.gstRegApproaching) status = 'approaching';
  const pct = Number(out.gstRegPctTenths) / 10;
  const barRatio = Math.max(0, Math.min(1, Number(out.gstRegBarPct) / 100));
  return {
    turnover: _minorToNumber(turnoverMinor),
    turnoverMinor,
    threshold: GST_REG_THRESHOLD,
    nearThreshold: GST_NEAR_THRESHOLD,
    remaining: _minorToNumber(out.gstRegRemainingMinor),
    remainingMinor: out.gstRegRemainingMinor,
    excess: _minorToNumber(out.gstRegExcessMinor),
    excessMinor: out.gstRegExcessMinor,
    pct,
    barRatio,
    exactAtThreshold: out.gstRegExactAt60k,
    mandatory: out.gstRegMandatory,
    status
  };
}

function computeProvisionalTax(options = {}) {
  const ritMinor = _toMinorClamped(options.prevRit, 500000);
  const upliftMode = options.upliftMode === 'prior2yr10' ? 'prior2yr10' : 'standard5';
  const gstFrequency = options.gstFrequency === 'sixMonthly2' ? 'sixMonthly2' : 'standard3';
  const res = _engine.evaluate({
    amountNzd: '0.00',
    mode: 'extract_gst',
    annualTurnoverNzd: '0.00',
    priorYearRitNzd: _minorToMajorInputStr(ritMinor),
    gstFrequency,
    upliftMode
  });
  const out = res.snapshot.outputs;
  const required = Boolean(out.provRequired);
  const count = Number(out.instCount);
  const dates = count === 2 ? ['28 Oct', '7 May'] : ['28 Aug', '15 Jan', '7 May'];
  const minors = count === 2
    ? [out.inst1Minor, out.inst2Minor]
    : [out.inst1Minor, out.inst2Minor, out.inst3Minor];
  const instalments = dates.map((date, idx) => ({
    index: idx + 1,
    date,
    amountMinor: minors[idx],
    amount: _minorToNumber(minors[idx]),
    cumulativePct: count === 2
      ? (idx === 0 ? '50%' : '100%')
      : (idx === 0 ? '33.3%' : idx === 1 ? '66.7%' : '100%')
  }));
  return {
    rit: _minorToNumber(ritMinor),
    ritMinor,
    threshold: PROV_RIT_THRESHOLD,
    safeHarbourThreshold: PROV_SAFE_HARBOUR_RIT,
    required,
    upliftMode,
    upliftRate: Number(out.upliftRatePct) / 100,
    upliftAmount: _minorToNumber(out.provUpliftMinor),
    upliftAmountMinor: out.provUpliftMinor,
    totalProv: _minorToNumber(out.provAnnualMinor),
    totalProvMinor: out.provAnnualMinor,
    perInstalment: instalments[0]?.amount ?? 0,
    perInstalmentMinor: instalments[0]?.amountMinor ?? 0n,
    instalmentCount: count,
    gstFrequency,
    instalments,
    safeHarbourEligible: Boolean(out.safeHarbourEligible),
    headroomTo5k: _minorToNumber(out.provHeadroomMinor),
    headroomTo5kMinor: out.provHeadroomMinor,
    over5kBy: _minorToNumber(out.provOver5kMinor),
    over5kByMinor: out.provOver5kMinor,
    status: required ? 'required' : 'exempt'
  };
}

function buildStateFromV1(raw, defaults) {
  const safe = { ...defaults };
  if (!raw || typeof raw !== 'object') return safe;
  if (raw.tab === 'gst' || raw.tab === 'prov') safe.tab = raw.tab;
  if (raw.gstDirection === 'inclToExcl' || raw.gstDirection === 'exclToIncl') safe.gstDirection = raw.gstDirection;
  if (Number.isFinite(Number(raw.gstAmount))) safe.gstAmount = clampMoney(raw.gstAmount, 100000000);
  if (Number.isFinite(Number(raw.turnover12m))) safe.turnover12m = clampMoney(raw.turnover12m, 500000);
  if (Number.isFinite(Number(raw.prevRit))) safe.prevRit = clampMoney(raw.prevRit, 500000);
  if (raw.gstFrequency === 'standard3' || raw.gstFrequency === 'sixMonthly2') safe.gstFrequency = raw.gstFrequency;
  if (raw.upliftMode === 'standard5' || raw.upliftMode === 'prior2yr10') safe.upliftMode = raw.upliftMode;
  return safe;
}

function isValidV2State(candidate) {
  if (!candidate || typeof candidate !== 'object') return false;
  if (candidate.schemaVersion !== 2) return false;
  if (!Number.isInteger(candidate.revision) || candidate.revision < 0) return false;
  if (candidate.tab !== 'gst' && candidate.tab !== 'prov') return false;
  if (candidate.gstDirection !== 'inclToExcl' && candidate.gstDirection !== 'exclToIncl') return false;
  if (candidate.gstFrequency !== 'standard3' && candidate.gstFrequency !== 'sixMonthly2') return false;
  if (candidate.upliftMode !== 'standard5' && candidate.upliftMode !== 'prior2yr10') return false;
  for (const [k, max] of [['gstAmount', 100000000], ['turnover12m', 500000], ['prevRit', 500000]]) {
    const v = candidate[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max) return false;
  }
  return true;
}

function projectV2ToV1(v2) {
  if (!isValidV2State(v2)) return { lossless: false, v1State: null };
  return {
    lossless: true,
    v1State: {
      tab: v2.tab,
      gstDirection: v2.gstDirection,
      gstAmount: v2.gstAmount,
      turnover12m: v2.turnover12m,
      prevRit: v2.prevRit,
      gstFrequency: v2.gstFrequency,
      upliftMode: v2.upliftMode
    }
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    GST_RATE,
    GST_EXTRACTION_NUM,
    GST_EXTRACTION_DEN,
    GST_REG_THRESHOLD,
    GST_NEAR_THRESHOLD,
    PROV_RIT_THRESHOLD,
    PROV_UPLIFT_STD,
    PROV_UPLIFT_PRIOR2,
    PROV_SAFE_HARBOUR_RIT,
    GST_AMOUNT_MAX_CENTS,
    TURNOVER_MAX_CENTS,
    RIT_MAX_CENTS,
    roundCents,
    clampMoney,
    formatMinorNZD,
    parseMoneyDraft,
    checkLawReviewDue,
    evaluateStrict,
    computeGst,
    computeGstThreshold,
    computeProvisionalTax,
    buildStateFromV1,
    isValidV2State,
    projectV2ToV1
  };
}
