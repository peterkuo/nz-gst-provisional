// Reproducible Three-Way Differential, Property, Metamorphic, Mutation & Rollback Suite (100% R236 self-contained).
// Compares: (1) Legacy baseline calc.js x (2) New calculator-kit engine x (3) Independent exact BigInt Oracle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const legacy = require('./legacy-calc-baseline.cjs');
const kit = require('../calc-kit.js');
const descriptor = require('../calc-descriptor.js');
const newCalc = require('../calc.js');
const engine = kit.createCalculatorEngine(descriptor);

// Independent pure BigInt HALF_UP oracle (zero shared runtime with calc-kit or legacy calc.js)
function oracleDivHalfUp(num, den) {
  const q = num / den;
  const r = num % den;
  return r * 2n >= den ? q + 1n : q;
}

function independentOracle(inp) {
  const amtCents = BigInt(inp.amountCents);
  const turnCents = BigInt(inp.turnoverCents);
  const ritCents = BigInt(inp.ritCents);
  const isAdd = inp.mode === 'add_gst';

  let exclCents, gstCents, inclCents;
  if (isAdd) {
    exclCents = amtCents;
    gstCents = oracleDivHalfUp(amtCents * 15n, 100n);
    inclCents = exclCents + gstCents;
  } else {
    inclCents = amtCents;
    gstCents = oracleDivHalfUp(amtCents * 3n, 23n);
    exclCents = inclCents - gstCents;
  }

  const gstRegMandatory = turnCents > 6000000n;
  const gstRegExactAt60k = turnCents === 6000000n;
  const gstRegApproaching = turnCents >= 5000000n;
  const gstRegRemainingCents = turnCents < 6000000n ? 6000000n - turnCents : 0n;
  const gstRegExcessCents = turnCents > 6000000n ? turnCents - 6000000n : 0n;

  const provRequired = ritCents > 500000n;
  const upliftPct = inp.upliftMode === 'prior2yr10' ? 110n : 105n;
  const provAnnualCents = provRequired ? oracleDivHalfUp(ritCents * upliftPct, 100n) : 0n;
  const provUpliftCents = provRequired ? provAnnualCents - ritCents : 0n;
  const safeHarbourEligible = ritCents < 6000000n;

  const count = inp.gstFrequency === 'sixMonthly2' ? 2n : 3n;
  const base = provAnnualCents / count;
  const inst1 = base;
  const inst2 = count === 2n ? provAnnualCents - base : base;
  const inst3 = count === 2n ? 0n : provAnnualCents - base * 2n;

  return {
    exclCents, gstCents, inclCents,
    gstRegMandatory, gstRegExactAt60k, gstRegApproaching,
    gstRegRemainingCents, gstRegExcessCents,
    provRequired, provAnnualCents, provUpliftCents, safeHarbourEligible,
    inst1, inst2, inst3
  };
}

function fmtCentsToStr(c) {
  const s = c.toString().padStart(3, '0');
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
}

function runLegacy(inp) {
  const amt = Number(fmtCentsToStr(inp.amountCents));
  const turn = Number(fmtCentsToStr(inp.turnoverCents));
  const rit = Number(fmtCentsToStr(inp.ritCents));
  const gst = legacy.computeGst(amt, inp.mode === 'add_gst' ? 'exclToIncl' : 'inclToExcl');
  const reg = legacy.computeGstThreshold(turn);
  const prov = legacy.computeProvisionalTax({
    prevRit: rit,
    upliftMode: inp.upliftMode,
    gstFrequency: inp.gstFrequency
  });
  const toC = n => BigInt(Math.round(n * 100));
  return {
    exclCents: toC(gst.excl),
    gstCents: toC(gst.gst),
    inclCents: toC(gst.incl),
    gstRegMandatory: reg.status === 'compulsory',
    gstRegExactAt60k: turn === 60000,
    gstRegApproaching: reg.status === 'approaching' || reg.status === 'compulsory',
    gstRegRemainingCents: toC(reg.remaining),
    gstRegExcessCents: toC(reg.excess),
    provRequired: prov.required,
    provAnnualCents: toC(prov.totalProv),
    provUpliftCents: toC(prov.upliftAmount),
    safeHarbourEligible: prov.safeHarbourEligible,
    inst1: toC(prov.instalments[0].amount),
    inst2: toC(prov.instalments[1].amount),
    inst3: inp.gstFrequency === 'sixMonthly2' ? 0n : toC(prov.instalments[2].amount)
  };
}

function runKit(inp) {
  const res = engine.evaluate({
    amountNzd: fmtCentsToStr(inp.amountCents),
    mode: inp.mode,
    annualTurnoverNzd: fmtCentsToStr(inp.turnoverCents),
    priorYearRitNzd: fmtCentsToStr(inp.ritCents),
    gstFrequency: inp.gstFrequency,
    upliftMode: inp.upliftMode
  });
  assert.equal(res.actionsAllowed, true, 'Engine rejected valid synthetic input: ' + res.reason);
  const o = res.snapshot.outputs;
  return {
    exclCents: o.exclMinor,
    gstCents: o.gstMinor,
    inclCents: o.inclMinor,
    gstRegMandatory: o.gstRegMandatory,
    gstRegExactAt60k: o.gstRegExactAt60k,
    gstRegApproaching: o.gstRegApproaching,
    gstRegRemainingCents: o.gstRegRemainingMinor,
    gstRegExcessCents: o.gstRegExcessMinor,
    provRequired: o.provRequired,
    provAnnualCents: o.provAnnualMinor,
    provUpliftCents: o.provUpliftMinor,
    safeHarbourEligible: o.safeHarbourEligible,
    inst1: o.inst1Minor,
    inst2: o.inst2Minor,
    inst3: o.inst3Minor
  };
}

function createPrng(seed = 20270101) {
  let s = seed >>> 0;
  return {
    next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    },
    pick(arr) { return arr[this.next() % arr.length]; },
    range(min, max) { return min + (this.next() % (max - min + 1)); }
  };
}

test('three-way shadow differential: legacy x calculator-kit x independent oracle (>= 1,200 cases)', () => {
  const rng = createPrng(20270101);
  const modes = ['add_gst', 'extract_gst'];
  const freqs = ['standard3', 'sixMonthly2'];
  const uplifts = ['standard5', 'prior2yr10'];

  const cases = [];
  // 1. Representative & historical bug recovery cases
  for (const amt of [0n, 1n, 10n, 100n, 1370n, 1450n, 1510n, 1590n, 11500n, 100000n, 115000n, 500000n, 10000000000n]) {
    for (const mode of modes) {
      cases.push({ amountCents: amt, mode, turnoverCents: 4800000n, ritCents: 800000n, gstFrequency: 'standard3', upliftMode: 'standard5' });
    }
  }
  // 2. Statutory boundary sweeps ($50k, $60k turnover; $5k, $60k RIT; exact half-cents)
  const turnBounds = [0n, 4999999n, 5000000n, 5000001n, 5500000n, 5999999n, 6000000n, 6000001n, 6500000n, 50000000n];
  const ritBounds = [0n, 499999n, 500000n, 500001n, 500010n, 800000n, 1000000n, 5999999n, 6000000n, 6000001n, 50000000n];
  for (const turn of turnBounds) {
    for (const rit of ritBounds) {
      cases.push({
        amountCents: BigInt(rng.range(100, 500000)),
        mode: rng.pick(modes),
        turnoverCents: turn,
        ritCents: rit,
        gstFrequency: rng.pick(freqs),
        upliftMode: rng.pick(uplifts)
      });
    }
  }
  // 3. Seeded random valid cases to exceed 1,200 total
  while (cases.length < 1200) {
    const bigAmt = rng.next() % 5 === 0
      ? BigInt(rng.range(1, 99999999)) * 100n + BigInt(rng.range(0, 99))
      : BigInt(rng.range(0, 1000000));
    cases.push({
      amountCents: bigAmt,
      mode: rng.pick(modes),
      turnoverCents: BigInt(rng.range(0, 50000000)),
      ritCents: BigInt(rng.range(0, 50000000)),
      gstFrequency: rng.pick(freqs),
      upliftMode: rng.pick(uplifts)
    });
  }

  let matched = 0;
  let legacyBugsFixed = 0;
  const fixedKinds = { gstFloatHalfUp: 0, gstReg60kExact: 0, provFloatHalfUp: 0 };
  const regressions = [];
  const bothWrong = [];

  for (let i = 0; i < cases.length; i++) {
    const inp = cases[i];
    const orc = independentOracle(inp);
    const leg = runLegacy(inp);
    const neo = runKit(inp);

    // Property invariants on new engine
    assert.equal(neo.exclCents + neo.gstCents, neo.inclCents, `GST conservation failed at ${i}`);
    assert.equal(neo.inst1 + neo.inst2 + neo.inst3, neo.provAnnualCents, `Instalment conservation failed at ${i}`);

    const neoOk = Object.keys(orc).every(k => neo[k] === orc[k]);
    const legOk = Object.keys(orc).every(k => leg[k] === orc[k]);

    if (neoOk && legOk) {
      matched += 1;
    } else if (legOk && !neoOk) {
      regressions.push({ i, inp, orc, leg, neo });
    } else if (!legOk && neoOk) {
      legacyBugsFixed += 1;
      const diffKeys = Object.keys(orc).filter(k => leg[k] !== orc[k]);
      for (const k of diffKeys) {
        if (k === 'gstRegMandatory') fixedKinds.gstReg60kExact += 1;
        else if (['gstCents', 'exclCents', 'inclCents'].includes(k)) fixedKinds.gstFloatHalfUp += 1;
        else fixedKinds.provFloatHalfUp += 1;
      }
    } else {
      bothWrong.push({ i, inp, orc, leg, neo });
    }
  }

  assert.equal(regressions.length, 0, `Regressions found: ${JSON.stringify(regressions.slice(0, 3))}`);
  assert.equal(bothWrong.length, 0, `Both engines diverged from oracle: ${JSON.stringify(bothWrong.slice(0, 3))}`);
  assert.equal(matched + legacyBugsFixed, cases.length);
  assert.ok(fixedKinds.gstFloatHalfUp > 0, 'Expected legacy float HALF_UP bugs to be caught & fixed');
  assert.ok(fixedKinds.gstReg60kExact > 0, 'Expected legacy s 51(1) exact $60k boundary bug to be caught & fixed');
  console.log(`Differential OK: total=${cases.length}, matched=${matched}, legacyBugsFixed=${legacyBugsFixed}`, fixedKinds);
});

test('metamorphic & invalid-input retraction tests', () => {
  // Invalid/empty/negative/extreme inputs strictly retracted
  const badSamples = [
    { amountNzd: '', annualTurnoverNzd: '48000', priorYearRitNzd: '8000' },
    { amountNzd: '-1', annualTurnoverNzd: '48000', priorYearRitNzd: '8000' },
    { amountNzd: '100.123', annualTurnoverNzd: '48000', priorYearRitNzd: '8000' },
    { amountNzd: '100000000.01', annualTurnoverNzd: '48000', priorYearRitNzd: '8000' },
    { amountNzd: '100', annualTurnoverNzd: '500000.01', priorYearRitNzd: '8000' },
    { amountNzd: '100', annualTurnoverNzd: '48000', priorYearRitNzd: '500000.01' }
  ];
  for (const patch of badSamples) {
    const res = engine.evaluate({ mode: 'extract_gst', gstFrequency: 'standard3', upliftMode: 'standard5', ...patch });
    assert.equal(res.actionsAllowed, false, `Expected retraction for ${JSON.stringify(patch)}`);
    assert.equal(res.snapshot, null);
  }
  // Metamorphic: scaling amount by 0 yields 0 GST regardless of direction
  for (const mode of ['add_gst', 'extract_gst']) {
    const r = engine.evaluate({ amountNzd: '0.00', mode, annualTurnoverNzd: '0', priorYearRitNzd: '0', gstFrequency: 'standard3', upliftMode: 'standard5' });
    assert.equal(r.snapshot.outputs.gstMinor, 0n);
    assert.equal(r.snapshot.outputs.exclMinor, 0n);
    assert.equal(r.snapshot.outputs.inclMinor, 0n);
  }
});

test('deliberate mutation fault-injection checks', () => {
  const oracleDoc = JSON.parse(readFileSync(new URL('./oracles/index.json', import.meta.url), 'utf8'));
  const verifyOracleSet = desc => {
    const eng = kit.createCalculatorEngine(desc);
    for (const oc of oracleDoc.cases) {
      const r = eng.evaluate(oc.input);
      assert.equal(r.actionsAllowed, true);
      for (const [k, want] of Object.entries(oc.expected)) {
        const got = typeof r.snapshot.outputs[k] === 'bigint' ? r.snapshot.outputs[k].toString() : r.snapshot.outputs[k];
        assert.equal(got, want, `Oracle ${oc.id}.${k}`);
      }
    }
  };
  verifyOracleSet(descriptor);

  // M1: Flip > to >= on $60k registration threshold
  const m1 = structuredClone(descriptor);
  m1.nodes.find(n => n.id === 'gstRegMandatory').op = 'logic.gte';
  assert.throws(() => verifyOracleSet(m1), /NZ-LAW-03C-TURNOVER-60000-EXACT/);

  // M2: Flip HALF_UP to FLOOR on GST add
  const m2 = structuredClone(descriptor);
  m2.nodes.find(n => n.id === 'gstFromAdd').rounding = 'FLOOR';
  assert.throws(() => verifyOracleSet(m2), /NZ-HIST-FLOAT-1370-HALF-UP/);

  // M3: Drop P3 remainder cent reconciliation
  const m3 = structuredClone(descriptor);
  m3.nodes.find(n => n.id === 'inst3Final').args = ['$n.inst3Base', { int: '0' }];
  m3.nodes.find(n => n.id === 'inst3Final').op = 'math.add';
  assert.throws(() => verifyOracleSet(m3), /NZ-HIST-PROV-500001-CENT-RECONCILE/);

  // M4: Stale year ruleSet rejected
  const out = engine.evaluate(oracleDoc.cases[0].input, { evaluationDate: '2027-04-01' });
  assert.equal(out.actionsAllowed, false);
});

test('bidirectional v1 -> v2 upgrade -> edit -> rollback -> v1 edit -> re-upgrade drill', () => {
  const defaults = { tab: 'gst', gstDirection: 'inclToExcl', gstAmount: 1150, turnover12m: 48000, prevRit: 8000, gstFrequency: 'standard3', upliftMode: 'standard5' };
  const initialV1 = { tab: 'prov', gstDirection: 'exclToIncl', gstAmount: 2500, turnover12m: 58000, prevRit: 12000, gstFrequency: 'standard3', upliftMode: 'standard5' };

  // Upgrade v1 -> v2
  const v1Parsed = newCalc.buildStateFromV1(initialV1, defaults);
  let v2 = { schemaVersion: 2, revision: 0, ...v1Parsed };
  assert.equal(newCalc.isValidV2State(v2), true);

  // Edit in v2
  v2 = { ...v2, revision: 1, gstAmount: 13.7, turnover12m: 60000, gstFrequency: 'sixMonthly2', upliftMode: 'prior2yr10' };
  assert.equal(newCalc.isValidV2State(v2), true);

  // Lossless downgrade back to v1
  const downgraded = newCalc.projectV2ToV1(v2);
  assert.equal(downgraded.lossless, true);
  assert.equal(downgraded.v1State.gstAmount, 13.7);
  assert.equal(downgraded.v1State.gstFrequency, 'sixMonthly2');

  // Legacy user edits in rolled-back v1
  const postRollbackV1 = { ...downgraded.v1State, prevRit: 15000 };

  // Re-upgrade back to v2 preserves all fields
  const reUpgraded = { schemaVersion: 2, revision: 0, ...newCalc.buildStateFromV1(postRollbackV1, defaults) };
  assert.equal(newCalc.isValidV2State(reUpgraded), true);
  assert.equal(reUpgraded.prevRit, 15000);
  assert.equal(reUpgraded.gstAmount, 13.7);
  assert.equal(reUpgraded.turnover12m, 60000);
  assert.equal(reUpgraded.upliftMode, 'prior2yr10');
});
