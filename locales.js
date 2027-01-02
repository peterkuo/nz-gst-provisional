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
    "regStatusVoluntary": "Voluntary (≤ $60k)",
    "regStatusApproaching": "Approaching $60k",
    "regStatusCompulsory": "Compulsory (> $60k)",
    "turnoverLabel": "12-month taxable sales (NZD)",
    "regThresholdMark": "$60,000 IRD limit",
    "regSummaryUnder": "{rem} headroom before exceeding the $60,000 GST registration limit ({pct}%).",
    "regSummaryNear": "Only {rem} below $60,000 — prepare to register if sales exceed $60k in any 12-month window ({pct}%).",
    "regSummaryExact60k": "At exact $60,000 limit — any additional taxable sale exceeds $60,000 and triggers compulsory GST registration (100%).",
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
    "invalidMissing": "Enter an amount (0 or more) to calculate.",
    "invalidNegative": "Amount cannot be negative.",
    "invalidFormat": "Enter a valid NZD amount (up to 2 decimal places).",
    "invalidOutOfRangeGst": "Enter an amount between $0.00 and $100,000,000.00.",
    "invalidOutOfRangeCap": "Enter an amount between $0.00 and $500,000.00.",
    "invalidStatus": "Check input",
    "reviewDueNotice": "Annual rules review due after {due}. Estimates remain open — verify current rates in myIR.",
    "disclaimerShort": "Local estimate only (NZ IRD 2026–2027 rules). Not official legal, tax, or financial advice.",
    "upliftHeading": "Provisional Tax Uplift Option",
    "upliftStd5": "Standard Option (+5% on prior year RIT)",
    "upliftPrior10": "Prior-2yr Fallback (+10% if prior return unfiled)",
    "upliftNote": "Default IRD Standard Option adds 5% to prior year RIT when RIT exceeded $5,000. If last year's return is not yet filed, IRD temporarily uses 110% of tax from two years prior.",
    "regionHeading": "Applicable Region & Official Constants (NZ)",
    "regionNotice": "Built strictly for New Zealand (NZ) IRD rules (2026–2027): 15% GST (official 3/23 extraction), > $60,000 12-month registration threshold (Goods and Services Tax Act 1985 s 51(1)), > $5,000 RIT provisional tax threshold (Income Tax Act 2007 Part RC), +5% standard uplift, 31 March balance date due dates (28 Aug / 15 Jan / 7 May, or 28 Oct / 7 May for 6-monthly GST), and < $60,000 UOMI safe harbour. Local estimate only — not official legal, tax, or financial advice. Verify figures in myIR or with your accountant.",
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


/* taione-share-result-i18n */
;(function(){
  var _sr = {"en":{"shareResult":"Share Result","shareCopied":"Result & link copied"},"zh-TW":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-HK":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-CN":{"shareResult":"分享结果","shareCopied":"已复制试算结果与链接"},"ja":{"shareResult":"結果を共有","shareCopied":"試算結果とリンクをコピーしました"},"ko":{"shareResult":"결과 공유","shareCopied":"계산 결과와 링크를 복사했습니다"},"de":{"shareResult":"Ergebnis teilen","shareCopied":"Ergebnis & Link kopiert"},"fr":{"shareResult":"Partager le résultat","shareCopied":"Résultat et lien copiés"},"es":{"shareResult":"Compartir resultado","shareCopied":"Resultado y enlace copiados"},"pt":{"shareResult":"Compartilhar resultado","shareCopied":"Resultado e link copiados"},"it":{"shareResult":"Condividi risultato","shareCopied":"Risultato e link copiati"},"nl":{"shareResult":"Resultaat delen","shareCopied":"Resultaat en link gekopieerd"},"sv":{"shareResult":"Dela resultat","shareCopied":"Resultat och länk kopierade"},"da":{"shareResult":"Del resultat","shareCopied":"Resultat og link kopieret"},"nb":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"no":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"pl":{"shareResult":"Udostępnij wynik","shareCopied":"Skopiowano wynik i link"},"ar":{"shareResult":"مشاركة النتيجة","shareCopied":"تم نسخ النتيجة والرابط"},"hi":{"shareResult":"परिणाम साझा करें","shareCopied":"परिणाम और लिंक कॉपी किए गए"},"id":{"shareResult":"Bagikan Hasil","shareCopied":"Hasil & tautan disalin"},"ms":{"shareResult":"Kongsi Hasil","shareCopied":"Hasil & pautan disalin"},"th":{"shareResult":"แชร์ผลลัพธ์","shareCopied":"คัดลอกผลลัพธ์และลิงก์แล้ว"},"vi":{"shareResult":"Chia sẻ kết quả","shareCopied":"Đã sao chép kết quả và liên kết"},"fil":{"shareResult":"Ibahagi ang Resulta","shareCopied":"Nakopya ang resulta at link"},"ru":{"shareResult":"Поделиться","shareCopied":"Результат и ссылка скопированы"},"tr":{"shareResult":"Sonucu Paylaş","shareCopied":"Sonuç ve bağlantı kopyalandı"},"bn":{"shareResult":"ফলাফল শেয়ার করুন","shareCopied":"ফলাফল ও লিঙ্ক কপি হয়েছে"}};
  if (typeof messages === 'object' && messages) {
    for (var _k in messages) {
      if (!Object.prototype.hasOwnProperty.call(messages, _k)) continue;
      var _t = _sr[_k] || _sr[_k.split('-')[0]] || _sr.en;
      var _o = messages[_k];
      if (!_o || typeof _o !== 'object') continue;
      var _add = {};
      if (!_o.shareResult) _add.shareResult = _t.shareResult;
      if (!_o.shareCopied) _add.shareCopied = _t.shareCopied;
      if (Object.keys(_add).length) {
        if (Object.isExtensible(_o)) Object.assign(_o, _add);
        else if (Object.isExtensible(messages)) messages[_k] = Object.freeze(Object.assign({}, _o, _add));
      }
    }
  }
})();
if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };
