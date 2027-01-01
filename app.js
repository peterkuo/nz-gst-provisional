'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'nz-gst-provisional.language';
const stateStorageKey = 'nz-gst-provisional.state';
const stateV2StorageKey = 'nz-gst-provisional.state.v2';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  tab: 'gst',
  gstDirection: 'inclToExcl',
  gstAmount: 1150,
  turnover12m: 48000,
  prevRit: 8000,
  gstFrequency: 'standard3',
  upliftMode: 'standard5'
});

let state = { ...DEFAULT_STATE };
let drafts = {
  gstAmount: String(DEFAULT_STATE.gstAmount),
  turnover12m: String(DEFAULT_STATE.turnover12m),
  prevRit: String(DEFAULT_STATE.prevRit)
};
let stateRevision = 0;
let preserveForeignV2 = false;
let undoSnapshot = null;
let toastTimer = 0;

function formatMoney(val) {
  const minor = typeof val === 'bigint'
    ? val
    : Math.round((Number(val) || 0) * 100);
  return formatMinorNZD(minor);
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.onUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
    undoBtn.onclick = () => {
      options.onUndo();
      hideToast();
    };
  } else if (undoBtn) {
    undoBtn.hidden = true;
    undoBtn.onclick = null;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, options.durationMs || 2200);
}

function hideToast() {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  if (undoBtn) {
    undoBtn.hidden = true;
    undoBtn.onclick = null;
  }
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function syncDraftsFromState() {
  drafts = {
    gstAmount: String(state.gstAmount),
    turnover12m: String(state.turnover12m),
    prevRit: String(state.prevRit)
  };
}

function loadState() {
  try {
    const rawV2 = localStorage.getItem(stateV2StorageKey);
    if (rawV2 !== null) {
      let parsedV2;
      try {
        parsedV2 = JSON.parse(rawV2);
      } catch {
        preserveForeignV2 = true;
        return;
      }
      if (typeof parsedV2?.schemaVersion === 'number' && parsedV2.schemaVersion > 2) {
        preserveForeignV2 = true;
        return;
      }
      if (isValidV2State(parsedV2)) {
        state = {
          tab: parsedV2.tab,
          gstDirection: parsedV2.gstDirection,
          gstAmount: parsedV2.gstAmount,
          turnover12m: parsedV2.turnover12m,
          prevRit: parsedV2.prevRit,
          gstFrequency: parsedV2.gstFrequency,
          upliftMode: parsedV2.upliftMode
        };
        stateRevision = parsedV2.revision;
        syncDraftsFromState();
        return;
      }
      // Preserve invalid v2 untouched rather than overwriting from legacy v1.
      preserveForeignV2 = true;
      return;
    }

    const rawV1 = localStorage.getItem(stateStorageKey);
    if (!rawV1) return;
    const parsedV1 = JSON.parse(rawV1);
    if (!parsedV1 || typeof parsedV1 !== 'object') return;
    state = buildStateFromV1(parsedV1, DEFAULT_STATE);
    stateRevision = 0;
    syncDraftsFromState();

    // Non-destructive upgrade write & read-back verify (original v1 key stays untouched).
    const candidate = { schemaVersion: 2, revision: stateRevision, ...state };
    const serialized = JSON.stringify(candidate);
    if (localStorage.getItem(stateV2StorageKey) === null) {
      localStorage.setItem(stateV2StorageKey, serialized);
      const readBack = localStorage.getItem(stateV2StorageKey);
      if (readBack !== serialized) preserveForeignV2 = true;
    }
  } catch {}
}

function saveState() {
  try {
    const projected = projectV2ToV1({ schemaVersion: 2, revision: stateRevision + 1, ...state });
    if (projected.lossless) {
      localStorage.setItem(stateStorageKey, JSON.stringify(projected.v1State));
    }
    if (!preserveForeignV2) {
      stateRevision += 1;
      localStorage.setItem(stateV2StorageKey, JSON.stringify({
        schemaVersion: 2,
        revision: stateRevision,
        ...state
      }));
    }
  } catch {}
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fillTemplate(str, vars) {
  return String(str).replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
}

function fieldErrorMessage(parsed, isGstAmount, t) {
  if (!parsed || parsed.status === 'ok') return '';
  if (parsed.status === 'missing') return t.invalidMissing;
  if (parsed.reason === 'negative-not-allowed') return t.invalidNegative;
  if (parsed.status === 'outOfRange' || parsed.reason === 'below-min' || parsed.reason === 'above-max') {
    return isGstAmount ? t.invalidOutOfRangeGst : t.invalidOutOfRangeCap;
  }
  return t.invalidFormat;
}

function setFieldError(inputId, errorId, message) {
  const input = el(inputId);
  const errNode = el(errorId);
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    errNode.textContent = message;
    errNode.hidden = false;
  } else {
    input.removeAttribute('aria-invalid');
    errNode.textContent = '';
    errNode.hidden = true;
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'nz-gst-provisional', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

function renderSvgChart(provResult) {
  const svg = el('provSvg');
  if (!svg) return;
  const W = 640;
  const H = 168;
  const padL = 104;
  const padR = 76;
  const chartW = W - padL - padR;

  const ns = 'http://www.w3.org/2000/svg';
  const makeSvg = (tag, attrs = {}, text) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  svg.replaceChildren();

  if (!provResult) {
    svg.append(
      makeSvg('rect', { x: padL, y: 66, width: chartW, height: 32, rx: 6, fill: '#ebe8dd' }),
      makeSvg('text', {
        x: W / 2, y: 86, 'text-anchor': 'middle',
        fill: '#56635b', 'font-size': 12.5, 'font-weight': 600
      }, 'Enter a valid prior year RIT ($0 – $500,000)')
    );
    return;
  }

  const items = [];
  items.push({
    label: 'Prior RIT',
    sub: provResult.required ? '> $5k' : '≤ $5k',
    value: provResult.ritMinor,
    valueNum: provResult.rit,
    color: provResult.required ? '#275342' : '#7b877f'
  });
  for (const inst of provResult.instalments) {
    items.push({
      label: `P${inst.index} · ${inst.date}`,
      sub: inst.cumulativePct,
      value: inst.amountMinor,
      valueNum: inst.amount,
      color: provResult.required ? '#3b735d' : '#c6c3b6'
    });
  }

  const maxVal = Math.max(8000, provResult.rit * 1.1, provResult.totalProv * 0.65, 5000 * 1.4);
  const scaleX = val => padL + Math.max(0, Math.min(1, val / maxVal)) * chartW;
  const rowH = items.length === 3 ? 34 : 28;
  const gapY = items.length === 3 ? 12 : 8;
  const startY = 24;

  const threshX = scaleX(provResult.threshold);
  svg.append(
    makeSvg('line', {
      x1: threshX, y1: 12, x2: threshX, y2: H - 14,
      stroke: '#9a5b13', 'stroke-width': 1.5, 'stroke-dasharray': '4 3'
    }),
    makeSvg('text', {
      x: threshX, y: 11, 'text-anchor': 'middle',
      fill: '#9a5b13', 'font-size': 10.5, 'font-weight': 700
    }, '$5k RIT limit')
  );

  items.forEach((item, idx) => {
    const y = startY + idx * (rowH + gapY);
    const barW = Math.max(2, scaleX(item.valueNum) - padL);
    svg.append(
      makeSvg('text', {
        x: padL - 8, y: y + rowH / 2 + 4,
        'text-anchor': 'end', fill: '#222d26', 'font-size': 12, 'font-weight': 600
      }, item.label),
      makeSvg('rect', {
        x: padL, y, width: chartW, height: rowH, rx: 6,
        fill: '#ebe8dd'
      }),
      makeSvg('rect', {
        x: padL, y, width: barW, height: rowH, rx: 6,
        fill: item.color
      }),
      makeSvg('text', {
        x: padL + chartW + 8, y: y + rowH / 2 + 4,
        fill: '#222d26', 'font-size': 11.5, 'font-weight': 700
      }, formatMinorNZD(item.value))
    );
  });
}

function render() {
  const t = messages[currentLang()];

  // Law reviewDue notice (stays open for calculations per R130/R196).
  const reviewNotice = checkLawReviewDue();
  const banner = el('lawReviewBanner');
  if (banner) {
    if (reviewNotice.due) {
      banner.textContent = fillTemplate(t.reviewDueNotice, { due: LAW_META.reviewDue });
      banner.hidden = false;
    } else {
      banner.textContent = '';
      banner.hidden = true;
    }
  }

  // Tabs
  const isGst = state.tab === 'gst';
  el('tabGst').setAttribute('aria-selected', String(isGst));
  el('tabProv').setAttribute('aria-selected', String(!isGst));
  el('panelGst').hidden = !isGst;
  el('panelProv').hidden = isGst;

  // Validate drafts strictly via calculator-kit parser (no silent coercion to $0).
  const gstParsed = parseMoneyDraft(drafts.gstAmount, GST_AMOUNT_MAX_CENTS);
  const turnParsed = parseMoneyDraft(drafts.turnover12m, TURNOVER_MAX_CENTS);
  const ritParsed = parseMoneyDraft(drafts.prevRit, RIT_MAX_CENTS);

  const gstErr = fieldErrorMessage(gstParsed, true, t);
  const turnErr = fieldErrorMessage(turnParsed, false, t);
  const ritErr = fieldErrorMessage(ritParsed, false, t);

  setFieldError('gstAmount', 'gstAmountError', gstErr);
  setFieldError('turnoverInput', 'turnoverError', turnErr);
  setFieldError('ritInput', 'ritError', ritErr);

  // Direction buttons & active input sync
  const inclMode = state.gstDirection !== 'exclToIncl';
  el('gstHeroLabel').textContent = inclMode ? t.gstHeroLabelIncl : t.gstHeroLabelExcl;
  el('gstModePill').textContent = inclMode ? t.gstPillIncl : t.gstPillExcl;
  el('dirInclToExcl').setAttribute('aria-pressed', String(inclMode));
  el('dirExclToIncl').setAttribute('aria-pressed', String(!inclMode));

  if (document.activeElement !== el('gstAmount')) {
    el('gstAmount').value = drafts.gstAmount;
  }
  for (const btn of document.querySelectorAll('.preset-gst')) {
    btn.setAttribute('aria-pressed', String(gstParsed.status === 'ok' && Number(btn.dataset.val) * 100 === Number(gstParsed.value)));
  }

  if (gstParsed.status === 'ok') {
    const gstEval = evaluateStrict({
      amountNzd: drafts.gstAmount.trim().replaceAll(',', ''),
      mode: inclMode ? 'extract_gst' : 'add_gst',
      annualTurnoverNzd: '0.00',
      priorYearRitNzd: '0.00',
      gstFrequency: state.gstFrequency,
      upliftMode: state.upliftMode
    });
    const out = gstEval.snapshot.outputs;
    el('gstHeroValue').textContent = formatMinorNZD(inclMode ? out.gstMinor : out.inclMinor);
    el('gstSubMetric').textContent = inclMode
      ? fillTemplate(t.gstSubIncl, { excl: formatMinorNZD(out.exclMinor) })
      : fillTemplate(t.gstSubExcl, { gst: formatMinorNZD(out.gstMinor) });
    el('bdExcl').textContent = formatMinorNZD(out.exclMinor);
    el('bdGst').textContent = formatMinorNZD(out.gstMinor);
    el('bdIncl').textContent = formatMinorNZD(out.inclMinor);
  } else {
    el('gstHeroValue').textContent = '—';
    el('gstSubMetric').textContent = gstErr;
    el('bdExcl').textContent = '—';
    el('bdGst').textContent = '—';
    el('bdIncl').textContent = '—';
  }

  // $60k registration threshold (GST Act 1985 s 51(1): strictly > $60,000)
  if (document.activeElement !== el('turnoverInput')) {
    el('turnoverInput').value = drafts.turnover12m;
  }
  const regPill = el('regStatusPill');
  const bar = el('regBarFill');
  if (turnParsed.status === 'ok') {
    const regEval = evaluateStrict({
      amountNzd: '0.00',
      mode: 'extract_gst',
      annualTurnoverNzd: drafts.turnover12m.trim().replaceAll(',', ''),
      priorYearRitNzd: '0.00',
      gstFrequency: state.gstFrequency,
      upliftMode: state.upliftMode
    });
    const out = regEval.snapshot.outputs;
    const regStatusCode = out.gstRegMandatory ? 'over' : out.gstRegApproaching ? 'near' : 'safe';
    const regStatusLabel = out.gstRegMandatory
      ? t.regStatusCompulsory
      : out.gstRegApproaching ? t.regStatusApproaching : t.regStatusVoluntary;
    const pct = Number(out.gstRegPctTenths) / 10;
    regPill.dataset.status = regStatusCode;
    regPill.textContent = regStatusLabel;
    bar.dataset.status = regStatusCode;
    bar.style.width = `${Number(out.gstRegBarPct)}%`;
    el('turnoverRange').value = String(Math.min(120000, Number(turnParsed.value) / 100));
    el('regSummaryText').textContent = out.gstRegMandatory
      ? fillTemplate(t.regSummaryOver, { over: formatMinorNZD(out.gstRegExcessMinor), pct })
      : out.gstRegExactAt60k
        ? t.regSummaryExact60k
        : out.gstRegApproaching
          ? fillTemplate(t.regSummaryNear, { rem: formatMinorNZD(out.gstRegRemainingMinor), pct })
          : fillTemplate(t.regSummaryUnder, { rem: formatMinorNZD(out.gstRegRemainingMinor), pct });
  } else {
    regPill.dataset.status = 'over';
    regPill.textContent = t.invalidStatus;
    bar.dataset.status = 'safe';
    bar.style.width = '0%';
    el('regSummaryText').textContent = '—';
  }
  el('copyGstSummary').disabled = gstParsed.status !== 'ok' || turnParsed.status !== 'ok';

  // Provisional Tax
  if (document.activeElement !== el('ritInput')) {
    el('ritInput').value = drafts.prevRit;
  }
  for (const btn of document.querySelectorAll('.preset-rit')) {
    btn.setAttribute('aria-pressed', String(ritParsed.status === 'ok' && Number(btn.dataset.val) * 100 === Number(ritParsed.value)));
  }
  el('freqStandard3').setAttribute('aria-pressed', String(state.gstFrequency === 'standard3'));
  el('freqSixMo2').setAttribute('aria-pressed', String(state.gstFrequency === 'sixMonthly2'));
  el('upliftStd5').setAttribute('aria-pressed', String(state.upliftMode === 'standard5'));
  el('upliftPrior10').setAttribute('aria-pressed', String(state.upliftMode === 'prior2yr10'));

  const provPill = el('provStatusPill');
  const list = el('instalmentList');
  list.replaceChildren();

  if (ritParsed.status === 'ok') {
    const prov = computeProvisionalTax({
      prevRit: Number(ritParsed.value) / 100,
      upliftMode: state.upliftMode,
      gstFrequency: state.gstFrequency
    });
    el('ritRange').value = String(Math.min(80000, prov.rit));
    const upliftPctText = prov.upliftMode === 'prior2yr10' ? '+10%' : '+5%';
    el('provHeroLabel').textContent = prov.required
      ? fillTemplate(t.provHeroLabel, { uplift: upliftPctText })
      : t.provHeroExemptLabel;
    provPill.dataset.status = prov.required ? 'near' : 'safe';
    provPill.textContent = prov.required ? t.provStatusRequired : t.provStatusExempt;

    el('provHeroValue').textContent = formatMinorNZD(prov.totalProvMinor);
    const unequal = prov.instalments.some(item => item.amountMinor !== prov.perInstalmentMinor);
    const schedule = prov.instalments.map(item => formatMinorNZD(item.amountMinor)).join(' + ');
    el('provSubMetric').textContent = prov.required
      ? unequal ? schedule : fillTemplate(t.provSubRequired, { count: prov.instalmentCount, each: formatMinorNZD(prov.perInstalmentMinor) })
      : t.provSubExempt;

    el('bdRit').textContent = formatMinorNZD(prov.ritMinor);
    el('bdUplift').textContent = formatMinorNZD(prov.upliftAmountMinor);
    el('bdPerInst').textContent = unequal ? schedule : formatMinorNZD(prov.perInstalmentMinor);

    for (const inst of prov.instalments) {
      const li = document.createElement('li');
      li.className = 'inst-item';
      const left = document.createElement('div');
      left.className = 'inst-date';
      const dateStrong = document.createElement('strong');
      dateStrong.textContent = `P${inst.index} · ${inst.date}`;
      const pctSmall = document.createElement('small');
      pctSmall.className = 'num';
      pctSmall.textContent = `(${inst.cumulativePct} cumulative)`;
      left.append(dateStrong, pctSmall);
      const amt = document.createElement('strong');
      amt.className = 'num';
      amt.dir = 'ltr';
      amt.textContent = formatMinorNZD(inst.amountMinor);
      li.append(left, amt);
      list.append(li);
    }

    el('safeHarbourNote').textContent = !prov.required
      ? fillTemplate(t.scheduleExemptNote, { headroom: formatMinorNZD(prov.headroomTo5kMinor) })
      : prov.safeHarbourEligible ? t.safeHarbourEligible : t.safeHarbourAbove;

    renderSvgChart(prov);
    el('copyProvSummary').disabled = false;
  } else {
    el('provHeroLabel').textContent = t.invalidStatus;
    provPill.dataset.status = 'over';
    provPill.textContent = t.invalidStatus;
    el('provHeroValue').textContent = '—';
    el('provSubMetric').textContent = ritErr;
    el('bdRit').textContent = '—';
    el('bdUplift').textContent = '—';
    el('bdPerInst').textContent = '—';
    el('safeHarbourNote').textContent = '—';
    renderSvgChart(null);
    el('copyProvSummary').disabled = true;
  }
}

async function copyText(text, successMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? successMsg : failMsg);
  } catch {
    showToast(failMsg);
  }
}

function applyValidNumericStep(fieldKey, inputId, deltaMajor, maxMajor, maxCents) {
  const parsed = parseMoneyDraft(drafts[fieldKey], maxCents);
  const current = parsed.status === 'ok' ? Number(parsed.value) / 100 : 0;
  const next = clampMoney(current + deltaMajor, maxMajor);
  state[fieldKey] = next;
  drafts[fieldKey] = String(next);
  el(inputId).value = drafts[fieldKey];
  saveState();
  render();
}

function wireEvents() {
  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(langStorageKey, choice);
      else localStorage.removeItem(langStorageKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').onclick = () => dialog.showModal();

  const shareBtn = el('share');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const t = messages[currentLang()];
      const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
      const title = document.title;
      const summary = url ? `${title} — ${url}` : title;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(url ? { title, text: title, url } : { title, text: title });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      await copyText(summary, t.shareCopied, t.shareFailed);
    };
  }

  // Tabs
  el('tabGst').onclick = () => { state.tab = 'gst'; saveState(); render(); };
  el('tabProv').onclick = () => { state.tab = 'prov'; saveState(); render(); };

  // GST controls
  el('dirInclToExcl').onclick = () => { state.gstDirection = 'inclToExcl'; saveState(); render(); };
  el('dirExclToIncl').onclick = () => { state.gstDirection = 'exclToIncl'; saveState(); render(); };

  el('gstAmountDown').onclick = () => applyValidNumericStep('gstAmount', 'gstAmount', -100, 100000000, GST_AMOUNT_MAX_CENTS);
  el('gstAmountUp').onclick = () => applyValidNumericStep('gstAmount', 'gstAmount', 100, 100000000, GST_AMOUNT_MAX_CENTS);
  el('gstAmount').oninput = () => {
    drafts.gstAmount = el('gstAmount').value;
    const parsed = parseMoneyDraft(drafts.gstAmount, GST_AMOUNT_MAX_CENTS);
    if (parsed.status === 'ok') {
      state.gstAmount = Number(parsed.value) / 100;
      saveState();
    }
    render();
  };
  el('gstAmount').onblur = () => render();

  for (const btn of document.querySelectorAll('.preset-gst')) {
    btn.onclick = () => {
      state.gstAmount = clampMoney(btn.dataset.val, 100000000);
      drafts.gstAmount = String(state.gstAmount);
      el('gstAmount').value = drafts.gstAmount;
      saveState();
      render();
    };
  }

  // Turnover $60k controls
  el('turnoverDown').onclick = () => applyValidNumericStep('turnover12m', 'turnoverInput', -5000, 500000, TURNOVER_MAX_CENTS);
  el('turnoverUp').onclick = () => applyValidNumericStep('turnover12m', 'turnoverInput', 5000, 500000, TURNOVER_MAX_CENTS);
  el('turnoverInput').oninput = () => {
    drafts.turnover12m = el('turnoverInput').value;
    const parsed = parseMoneyDraft(drafts.turnover12m, TURNOVER_MAX_CENTS);
    if (parsed.status === 'ok') {
      state.turnover12m = Number(parsed.value) / 100;
      saveState();
    }
    render();
  };
  el('turnoverInput').onblur = () => render();
  el('turnoverRange').oninput = () => {
    state.turnover12m = clampMoney(el('turnoverRange').value, 500000);
    drafts.turnover12m = String(state.turnover12m);
    el('turnoverInput').value = drafts.turnover12m;
    saveState();
    render();
  };

  // Provisional Tax controls
  el('ritDown').onclick = () => applyValidNumericStep('prevRit', 'ritInput', -500, 500000, RIT_MAX_CENTS);
  el('ritUp').onclick = () => applyValidNumericStep('prevRit', 'ritInput', 500, 500000, RIT_MAX_CENTS);
  el('ritInput').oninput = () => {
    drafts.prevRit = el('ritInput').value;
    const parsed = parseMoneyDraft(drafts.prevRit, RIT_MAX_CENTS);
    if (parsed.status === 'ok') {
      state.prevRit = Number(parsed.value) / 100;
      saveState();
    }
    render();
  };
  el('ritInput').onblur = () => render();
  el('ritRange').oninput = () => {
    state.prevRit = clampMoney(el('ritRange').value, 500000);
    drafts.prevRit = String(state.prevRit);
    el('ritInput').value = drafts.prevRit;
    saveState();
    render();
  };

  for (const btn of document.querySelectorAll('.preset-rit')) {
    btn.onclick = () => {
      state.prevRit = clampMoney(btn.dataset.val, 500000);
      drafts.prevRit = String(state.prevRit);
      el('ritInput').value = drafts.prevRit;
      saveState();
      render();
    };
  }

  el('freqStandard3').onclick = () => { state.gstFrequency = 'standard3'; saveState(); render(); };
  el('freqSixMo2').onclick = () => { state.gstFrequency = 'sixMonthly2'; saveState(); render(); };
  el('upliftStd5').onclick = () => { state.upliftMode = 'standard5'; saveState(); render(); };
  el('upliftPrior10').onclick = () => { state.upliftMode = 'prior2yr10'; saveState(); render(); };

  // Copy & Reset
  el('copyGstSummary').onclick = () => {
    const gstParsed = parseMoneyDraft(drafts.gstAmount, GST_AMOUNT_MAX_CENTS);
    const turnParsed = parseMoneyDraft(drafts.turnover12m, TURNOVER_MAX_CENTS);
    if (gstParsed.status !== 'ok' || turnParsed.status !== 'ok') return;
    const t = messages[currentLang()];
    const gst = computeGst(Number(gstParsed.value) / 100, state.gstDirection);
    const reg = computeGstThreshold(Number(turnParsed.value) / 100);
    const regLabel = reg.status === 'compulsory'
      ? t.regStatusCompulsory
      : reg.status === 'approaching' ? t.regStatusApproaching : t.regStatusVoluntary;
    const msg = fillTemplate(t.gstSummaryTemplate, {
      dir: gst.direction === 'inclToExcl' ? t.dirInclToExcl : t.dirExclToIncl,
      excl: formatMinorNZD(gst.exclMinor),
      gst: formatMinorNZD(gst.gstMinor),
      incl: formatMinorNZD(gst.inclMinor),
      turnover: formatMinorNZD(reg.turnoverMinor),
      regStatus: regLabel
    });
    copyText(msg, t.copied, t.copyFallback);
  };

  el('copyProvSummary').onclick = () => {
    const ritParsed = parseMoneyDraft(drafts.prevRit, RIT_MAX_CENTS);
    if (ritParsed.status !== 'ok') return;
    const t = messages[currentLang()];
    const prov = computeProvisionalTax({
      prevRit: Number(ritParsed.value) / 100,
      upliftMode: state.upliftMode,
      gstFrequency: state.gstFrequency
    });
    const schedule = prov.required
      ? prov.instalments.map(i => `${i.date}: ${formatMinorNZD(i.amountMinor)}`).join(' | ')
      : t.provStatusExempt;
    const msg = fillTemplate(t.provSummaryTemplate, {
      uplift: prov.upliftMode === 'prior2yr10' ? '+10%' : '+5%',
      rit: formatMinorNZD(prov.ritMinor),
      total: formatMinorNZD(prov.totalProvMinor),
      freq: prov.gstFrequency === 'sixMonthly2' ? '2x (6-mo GST)' : '3x (Standard)',
      schedule
    });
    copyText(msg, t.copied, t.copyFallback);
  };

  const resetAll = () => {
    const t = messages[currentLang()];
    undoSnapshot = { state: { ...state }, drafts: { ...drafts } };
    const keepTab = state.tab;
    state = { ...DEFAULT_STATE, tab: keepTab };
    syncDraftsFromState();
    saveState();
    render();
    showToast(t.resetDone, {
      durationMs: 4200,
      onUndo: () => {
        if (!undoSnapshot) return;
        state = { ...undoSnapshot.state };
        drafts = { ...undoSnapshot.drafts };
        undoSnapshot = null;
        saveState();
        render();
      }
    });
  };
  el('resetGst').onclick = resetAll;
  el('resetProv').onclick = resetAll;
}

loadState();
wireEvents();
translate();
