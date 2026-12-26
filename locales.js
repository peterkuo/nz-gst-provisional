'use strict';

// (A)-class New Zealand app: UI supports English (en) per specification.
// Any unsupported primary browser language falls back to English per webapp-kit/languages.md.
const messages = {
  "en": {
    "name": "English",
    "appTitle": "NZ GST 15% & Prov Tax",
    "regionBadge": "NZ Only",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help & Rules",
    "close": "Close",
    "share": "Share",
    "shareCopied": "Link copied.",
    "shareFailed": "Unable to share or copy the link.",
    "tabGst": "15% GST & $60k",
    "tabProv": "Provisional Tax",
    "gstHeroLabelIncl": "15% GST extracted (3/23)",
    "gstHeroLabelExcl": "GST-inclusive total (+15%)",
    "gstPillIncl": "Incl. → Excl. (× 3/23)",
    "gstPillExcl": "Excl. → Incl. (+15%)",
    "gstSubIncl": "Excl. GST: {excl}",
    "gstSubExcl": "GST component: {gst}",
    "bdExcl": "Excl. GST",
    "bdGst": "15% GST",
    "bdIncl": "Incl. GST",
    "gstDirLabel": "Calculation direction",
    "dirInclToExcl": "Incl. GST → Excl. (× 3/23)",
    "dirExclToIncl": "Excl. GST → Incl. (+15%)",
    "gstAmountLabel": "Amount (NZD)",
    "presetsLabel": "Quick amounts",
    "regHeading": "12-Month Turnover & $60k Threshold",
    "regStatusVoluntary": "Voluntary (< $60k)",
    "regStatusApproaching": "Approaching $60k",
    "regStatusCompulsory": "Compulsory (≥ $60k)",
    "turnoverLabel": "12-month taxable sales (NZD)",
    "regThresholdMark": "$60,000 IRD limit",
    "regSummaryUnder": "{rem} headroom before compulsory $60,000 GST registration ({pct}%).",
    "regSummaryNear": "Only {rem} below $60,000 — prepare to register if sales reach $60k in any 12-month window ({pct}%).",
    "regSummaryOver": "{over} above the $60,000 compulsory registration threshold ({pct}%).",
    "provHeroLabel": "Total provisional tax ({uplift})",
    "provHeroExemptLabel": "Provisional tax not required",
    "provStatusExempt": "RIT ≤ $5,000",
    "provStatusRequired": "Required (> $5k RIT)",
    "provSubRequired": "{count} instalments of {each} (31 Mar balance date)",
    "provSubExempt": "Pay any terminal tax by 7 Feb (or 7 Apr with tax agent)",
    "bdRit": "Prior year RIT",
    "bdUplift": "Uplift amount",
    "bdPerInst": "Per instalment",
    "ritLabel": "Prior year Residual Income Tax (RIT)",
    "ritPresetsLabel": "Quick RIT examples",
    "freqLabel": "31 March balance date schedule",
    "freqStandard3": "3 instalments (Standard / 1–2mo GST)",
    "freqSixMo2": "2 instalments (6-monthly GST)",
    "scheduleTitle": "Instalment Schedule & $5k RIT Radar",
    "scheduleExemptNote": "RIT is $5,000 or less ({headroom} below threshold). Provisional tax is optional; settle any tax at terminal date.",
    "safeHarbourEligible": "Safe harbour note: If final RIT stays under $60,000 under the Standard Option, IRD generally applies UOMI only from terminal tax date.",
    "safeHarbourAbove": "Above $60,000 RIT: UOMI safe harbour does not apply — review final instalment against actual expected RIT.",
    "copySummary": "Copy summary",
    "reset": "Reset",
    "copied": "Summary copied to clipboard.",
    "copyFallback": "Copy failed. Please select and copy from screen.",
    "resetDone": "Inputs reset.",
    "undo": "Undo",
    "disclaimerShort": "Local estimate only (NZ IRD 2025–2026 rules). Not official legal, tax, or financial advice.",
    "upliftHeading": "Provisional Tax Uplift Option",
    "upliftStd5": "Standard Option (+5% on prior year RIT)",
    "upliftPrior10": "Prior-2yr Fallback (+10% if prior return unfiled)",
    "upliftNote": "Default IRD Standard Option adds 5% to prior year RIT when RIT exceeded $5,000. If last year's return is not yet filed, IRD temporarily uses 110% of tax from two years prior.",
    "regionHeading": "Applicable Region & Official Constants (NZ)",
    "regionNotice": "Built strictly for New Zealand (NZ) IRD rules (2025–2026): 15% GST (official 3/23 extraction), $60,000 12-month registration threshold (GST Act 1985 s 51), $5,000 RIT provisional tax threshold, +5% standard uplift, 31 March balance date due dates (28 Aug / 15 Jan / 7 May, or 28 Oct / 7 May for 6-monthly GST), and $60,000 UOMI safe harbour. Local estimate only — not official legal, tax, or financial advice. Verify figures in myIR or with your accountant.",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "moreApps": "More apps by TaiOne ↗",
    "moreAppsAria": "More apps by TaiOne (opens in a new tab)",
    "feedback": "Report issue / suggestion / wish",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online.",
    "gstSummaryTemplate": "NZ 15% GST Estimate ({dir})\nExcl. GST: {excl} · 15% GST: {gst} · Incl. GST: {incl}\n12m Turnover: {turnover} ({regStatus} vs $60k threshold)",
    "provSummaryTemplate": "NZ IRD Provisional Tax Estimate ({uplift})\nPrior RIT: {rit} · Total Prov Tax: {total}\nSchedule ({freq}): {schedule}"
  }
};

function matchLanguage(tag) {
  if (!tag) return;
  const [base] = String(tag).toLowerCase().replaceAll('_', '-').split('-');
  if (Object.hasOwn(messages, base)) return base;
}

function detectLanguage(preferences, language) {
  const primary = preferences?.[0] || language;
  return matchLanguage(primary) || 'en';
}

if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };
