'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'nz-gst-provisional.language';
const stateStorageKey = 'nz-gst-provisional.state';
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
let undoSnapshot = null;
let toastTimer = 0;

const fmtNZD = new Intl.NumberFormat('en-NZ', {
  style: 'currency',
  currency: 'NZD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function formatMoney(val) {
  return fmtNZD.format(Number(val) || 0);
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

function loadState() {
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;
    if (parsed.tab === 'gst' || parsed.tab === 'prov') state.tab = parsed.tab;
    if (parsed.gstDirection === 'inclToExcl' || parsed.gstDirection === 'exclToIncl') {
      state.gstDirection = parsed.gstDirection;
    }
    if (Number.isFinite(Number(parsed.gstAmount))) state.gstAmount = clampMoney(parsed.gstAmount);
    if (Number.isFinite(Number(parsed.turnover12m))) state.turnover12m = clampMoney(parsed.turnover12m, 500000);
    if (Number.isFinite(Number(parsed.prevRit))) state.prevRit = clampMoney(parsed.prevRit, 500000);
    if (parsed.gstFrequency === 'standard3' || parsed.gstFrequency === 'sixMonthly2') {
      state.gstFrequency = parsed.gstFrequency;
    }
    if (parsed.upliftMode === 'standard5' || parsed.upliftMode === 'prior2yr10') {
      state.upliftMode = parsed.upliftMode;
    }
  } catch {}
}

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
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

  const items = [];
  items.push({
    label: 'Prior RIT',
    sub: provResult.required ? '> $5k' : '≤ $5k',
    value: provResult.rit,
    color: provResult.required ? '#275342' : '#7b877f'
  });
  for (const inst of provResult.instalments) {
    items.push({
      label: `P${inst.index} · ${inst.date}`,
      sub: inst.cumulativePct,
      value: inst.amount,
      color: provResult.required ? '#3b735d' : '#c6c3b6'
    });
  }

  const maxVal = Math.max(8000, provResult.rit * 1.1, provResult.totalProv * 0.65, 5000 * 1.4);
  const scaleX = val => padL + Math.max(0, Math.min(1, val / maxVal)) * chartW;
  const rowH = items.length === 3 ? 34 : 28;
  const gapY = items.length === 3 ? 12 : 8;
  const startY = 24;

  const ns = 'http://www.w3.org/2000/svg';
  const makeSvg = (tag, attrs = {}, text) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  svg.replaceChildren();

  // $5,000 RIT threshold vertical reference line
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
    const barW = Math.max(2, scaleX(item.value) - padL);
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
      }, formatMoney(item.value))
    );
  });
}

function render() {
  const t = messages[currentLang()];

  // Tabs
  const isGst = state.tab === 'gst';
  el('tabGst').setAttribute('aria-selected', String(isGst));
  el('tabProv').setAttribute('aria-selected', String(!isGst));
  el('panelGst').hidden = !isGst;
  el('panelProv').hidden = isGst;

  // GST calculation
  const gst = computeGst(state.gstAmount, state.gstDirection);
  const inclMode = gst.direction === 'inclToExcl';
  el('gstHeroLabel').textContent = inclMode ? t.gstHeroLabelIncl : t.gstHeroLabelExcl;
  el('gstModePill').textContent = inclMode ? t.gstPillIncl : t.gstPillExcl;
  el('gstHeroValue').textContent = formatMoney(inclMode ? gst.gst : gst.incl);
  el('gstSubMetric').textContent = inclMode
    ? fillTemplate(t.gstSubIncl, { excl: formatMoney(gst.excl) })
    : fillTemplate(t.gstSubExcl, { gst: formatMoney(gst.gst) });
  el('bdExcl').textContent = formatMoney(gst.excl);
  el('bdGst').textContent = formatMoney(gst.gst);
  el('bdIncl').textContent = formatMoney(gst.incl);

  el('dirInclToExcl').setAttribute('aria-pressed', String(inclMode));
  el('dirExclToIncl').setAttribute('aria-pressed', String(!inclMode));
  if (document.activeElement !== el('gstAmount')) {
    el('gstAmount').value = String(state.gstAmount);
  }
  for (const btn of document.querySelectorAll('.preset-gst')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.val) === state.gstAmount));
  }

  // $60k registration threshold
  const reg = computeGstThreshold(state.turnover12m);
  const regStatusCode = reg.status === 'compulsory' ? 'over' : reg.status === 'approaching' ? 'near' : 'safe';
  const regStatusLabel = reg.status === 'compulsory'
    ? t.regStatusCompulsory
    : reg.status === 'approaching' ? t.regStatusApproaching : t.regStatusVoluntary;
  const regPill = el('regStatusPill');
  regPill.dataset.status = regStatusCode;
  regPill.textContent = regStatusLabel;

  const bar = el('regBarFill');
  bar.dataset.status = regStatusCode;
  bar.style.width = `${Math.round(reg.barRatio * 100)}%`;

  if (document.activeElement !== el('turnoverInput')) {
    el('turnoverInput').value = String(state.turnover12m);
  }
  el('turnoverRange').value = String(Math.min(120000, state.turnover12m));
  el('regSummaryText').textContent = reg.status === 'compulsory'
    ? fillTemplate(t.regSummaryOver, { over: formatMoney(reg.excess), pct: reg.pct })
    : reg.status === 'approaching'
      ? fillTemplate(t.regSummaryNear, { rem: formatMoney(reg.remaining), pct: reg.pct })
      : fillTemplate(t.regSummaryUnder, { rem: formatMoney(reg.remaining), pct: reg.pct });

  // Provisional Tax
  const prov = computeProvisionalTax({
    prevRit: state.prevRit,
    upliftMode: state.upliftMode,
    gstFrequency: state.gstFrequency
  });
  const upliftPctText = prov.upliftMode === 'prior2yr10' ? '+10%' : '+5%';
  el('provHeroLabel').textContent = prov.required
    ? fillTemplate(t.provHeroLabel, { uplift: upliftPctText })
    : t.provHeroExemptLabel;
  const provPill = el('provStatusPill');
  provPill.dataset.status = prov.required ? 'near' : 'safe';
  provPill.textContent = prov.required ? t.provStatusRequired : t.provStatusExempt;

  el('provHeroValue').textContent = formatMoney(prov.totalProv);
  el('provSubMetric').textContent = prov.required
    ? fillTemplate(t.provSubRequired, { count: prov.instalmentCount, each: formatMoney(prov.perInstalment) })
    : t.provSubExempt;

  el('bdRit').textContent = formatMoney(prov.rit);
  el('bdUplift').textContent = formatMoney(prov.upliftAmount);
  el('bdPerInst').textContent = formatMoney(prov.perInstalment);

  if (document.activeElement !== el('ritInput')) {
    el('ritInput').value = String(state.prevRit);
  }
  el('ritRange').value = String(Math.min(80000, state.prevRit));
  for (const btn of document.querySelectorAll('.preset-rit')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.val) === state.prevRit));
  }

  el('freqStandard3').setAttribute('aria-pressed', String(state.gstFrequency === 'standard3'));
  el('freqSixMo2').setAttribute('aria-pressed', String(state.gstFrequency === 'sixMonthly2'));
  el('upliftStd5').setAttribute('aria-pressed', String(state.upliftMode === 'standard5'));
  el('upliftPrior10').setAttribute('aria-pressed', String(state.upliftMode === 'prior2yr10'));

  const list = el('instalmentList');
  list.replaceChildren();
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
    amt.textContent = formatMoney(inst.amount);
    li.append(left, amt);
    list.append(li);
  }

  el('safeHarbourNote').textContent = !prov.required
    ? fillTemplate(t.scheduleExemptNote, { headroom: formatMoney(prov.headroomTo5k) })
    : prov.safeHarbourEligible ? t.safeHarbourEligible : t.safeHarbourAbove;

  renderSvgChart(prov);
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

  el('gstAmountDown').onclick = () => {
    state.gstAmount = clampMoney(state.gstAmount - 100);
    saveState();
    render();
  };
  el('gstAmountUp').onclick = () => {
    state.gstAmount = clampMoney(state.gstAmount + 100);
    saveState();
    render();
  };
  el('gstAmount').oninput = () => {
    const val = el('gstAmount').value.trim();
    state.gstAmount = val === '' ? 0 : clampMoney(val);
    saveState();
    render();
  };
  el('gstAmount').onblur = () => render();

  for (const btn of document.querySelectorAll('.preset-gst')) {
    btn.onclick = () => {
      state.gstAmount = clampMoney(btn.dataset.val);
      saveState();
      render();
    };
  }

  // Turnover $60k controls
  el('turnoverDown').onclick = () => {
    state.turnover12m = clampMoney(state.turnover12m - 5000, 500000);
    saveState();
    render();
  };
  el('turnoverUp').onclick = () => {
    state.turnover12m = clampMoney(state.turnover12m + 5000, 500000);
    saveState();
    render();
  };
  el('turnoverInput').oninput = () => {
    const val = el('turnoverInput').value.trim();
    state.turnover12m = val === '' ? 0 : clampMoney(val, 500000);
    saveState();
    render();
  };
  el('turnoverInput').onblur = () => render();
  el('turnoverRange').oninput = () => {
    state.turnover12m = clampMoney(el('turnoverRange').value, 500000);
    saveState();
    render();
  };

  // Provisional Tax controls
  el('ritDown').onclick = () => {
    state.prevRit = clampMoney(state.prevRit - 500, 500000);
    saveState();
    render();
  };
  el('ritUp').onclick = () => {
    state.prevRit = clampMoney(state.prevRit + 500, 500000);
    saveState();
    render();
  };
  el('ritInput').oninput = () => {
    const val = el('ritInput').value.trim();
    state.prevRit = val === '' ? 0 : clampMoney(val, 500000);
    saveState();
    render();
  };
  el('ritInput').onblur = () => render();
  el('ritRange').oninput = () => {
    state.prevRit = clampMoney(el('ritRange').value, 500000);
    saveState();
    render();
  };

  for (const btn of document.querySelectorAll('.preset-rit')) {
    btn.onclick = () => {
      state.prevRit = clampMoney(btn.dataset.val, 500000);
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
    const t = messages[currentLang()];
    const gst = computeGst(state.gstAmount, state.gstDirection);
    const reg = computeGstThreshold(state.turnover12m);
    const regLabel = reg.status === 'compulsory'
      ? t.regStatusCompulsory
      : reg.status === 'approaching' ? t.regStatusApproaching : t.regStatusVoluntary;
    const msg = fillTemplate(t.gstSummaryTemplate, {
      dir: gst.direction === 'inclToExcl' ? t.dirInclToExcl : t.dirExclToIncl,
      excl: formatMoney(gst.excl),
      gst: formatMoney(gst.gst),
      incl: formatMoney(gst.incl),
      turnover: formatMoney(reg.turnover),
      regStatus: regLabel
    });
    copyText(msg, t.copied, t.copyFallback);
  };

  el('copyProvSummary').onclick = () => {
    const t = messages[currentLang()];
    const prov = computeProvisionalTax({
      prevRit: state.prevRit,
      upliftMode: state.upliftMode,
      gstFrequency: state.gstFrequency
    });
    const schedule = prov.required
      ? prov.instalments.map(i => `${i.date}: ${formatMoney(i.amount)}`).join(' | ')
      : t.provStatusExempt;
    const msg = fillTemplate(t.provSummaryTemplate, {
      uplift: prov.upliftMode === 'prior2yr10' ? '+10%' : '+5%',
      rit: formatMoney(prov.rit),
      total: formatMoney(prov.totalProv),
      freq: prov.gstFrequency === 'sixMonthly2' ? '2x (6-mo GST)' : '3x (Standard)',
      schedule
    });
    copyText(msg, t.copied, t.copyFallback);
  };

  const resetAll = () => {
    const t = messages[currentLang()];
    undoSnapshot = { ...state };
    const keepTab = state.tab;
    state = { ...DEFAULT_STATE, tab: keepTab };
    saveState();
    render();
    showToast(t.resetDone, {
      durationMs: 4200,
      onUndo: () => {
        if (!undoSnapshot) return;
        state = { ...undoSnapshot };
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
