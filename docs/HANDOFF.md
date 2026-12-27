# nz-gst-provisional 接手紀錄

## 專案定位與地區標記
- **產品名稱**：NZ GST 15% & Prov Tax（紐西蘭 GST 15% 與預繳稅）
- **Slug / 預期 Repo**：`nz-gst-provisional` / `peterkuo/nz-gst-provisional`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`NZ`**（New Zealand，公開清單 `webApps` 投遞標記為 `data-region="NZ"`）。
- **語系政策**：依規格，產品內文 UI 支援 `[en]`（其餘首選語系自動回退至 `en`）；`tools/directory-names.json` 已填齊全部 18 語系簡短在地名稱並註明適用紐西蘭（NZ）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 檔案分工、資料保存與離線機制
- `calc.js`：純計算引擎，實作紐西蘭 15% GST（`3/23` 含稅倒推拆稅、`+15%` 未稅加稅）、`$60,000` 12 個月應稅銷售額強制註冊門檻、IRD Provisional Tax `$5,000` RIT 門檻、Standard `+5%`（及「？」彈窗可選 Prior-2yr `+10%` 備援）、3 月 31 日標準會計年度分期（3 期 `28 Aug / 15 Jan / 7 May` 與 6 月制 GST 2 期 `28 Oct / 7 May` 整分對帳）與 `$60,000` RIT UOMI safe harbour 提示。
- `index.html` / `style.css` / `app.js` / `locales.js`：雙頁籤極簡介面（`15% GST & $60k`、`Provisional Tax`）、SVG 長條圖表、Reset 含 Undo Toast（`popover="manual"`）、雙導流按鈕（`#moreApps` 只放「？」彈窗底部、`#share` 依 R053 放「？」彈窗頂端）。
- 資料保存：僅於本機 `localStorage` 保存 `nz-gst-provisional.state` 與 `nz-gst-provisional.language`（均以 `try/catch` 保護），零伺服器上傳。
- `offline.html`：由 `node tools/prepare-preview.mjs` 建置之單檔零 CDN 離線包，僅保留 `#moreApps` 與 `#feedback` 白名單外連，含完整 MIT License。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs nz-gst-provisional --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs nz-gst-provisional
```

## GitHub 儲存庫與發布狀態
- **本機狀態**：已完成 `git init -b main` 與乾淨本機提交（`v001 · Beta`），已登記至 `webapp-kit` Local 清單（`catalog.mjs --add nz-gst-provisional "NZ GST 15% & Prov Tax"`）。
- **待辦交接**：**待 GH 發布員統一建倉、推送 `origin/main`、啟用 GitHub Pages（`main` `/` 根目錄）與投遞 `directory-queue`（標記 `data-region="NZ"` 與 `Beta` 標籤）**。本對話依單線解耦規範未執行 `gh repo create` 或 `git push`。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，建置 `offline.html`）
- `node --test tools/verify.mjs`：20/20 PASS（含 15% GST `3/23` 與 `$60k` 門檻邊界、Provisional Tax `$5k` RIT 與整分分期測試、`[en]` 語系回退、18 語系 `directory-names.json`、離線單檔白名單、SW 一致性與無孤兒控件檢查）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs nz-gst-provisional --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs nz-gst-provisional`（`concurrency-gate` 槽位保護下）：PASS（5/5 gates）
- 無頭 Edge 深度互動與 Hit-Test（`1280x800` 與 `390x844`、`file://offline.html`、雙頁籤切換、「？」彈窗、Reset+Undo）：PASS（0 溢位、0 遮擋、手機按鈕全數 ≥ 44×44px、0 error）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「Local estimate only (NZ IRD 2025–2026 rules). Not official legal, tax, or financial advice.」。
- 法規常數依據紐西蘭 Inland Revenue (IRD) 2025–2026 規定：GST 15%（`3/23` 拆稅）、Goods and Services Tax Act 1985 s 51（`$60,000` 12 個月強制註冊門檻）、Provisional Tax `$5,000` RIT 門檻、Standard Option `+5%` uplift（與未申報前年度時 `+10%` 2-year prior 備援）、31 March 標準會計年度分期日（`28 Aug / 15 Jan / 7 May` 與 6 月制 GST `28 Oct / 7 May`）及 `$60,000` RIT UOMI safe harbour。

## 已知限制與下一步
- 預設以紐西蘭標準 3 月 31 日結算日（31 March balance date）計算分期日；非標準結算日或使用 Ratio / AIM / Estimation 方法者須於 myIR 確認實際日期與金額。
- 待轉正（移除 `Beta`）前可補齊 18 語系完整 UI 翻譯（若需）、5 角色黑盒假人驗貨（Persona QA）與實機 Safari / Chrome 安裝測試。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T23:59:55.731Z
- **GitHub 儲存庫**：https://github.com/peterkuo/nz-gst-provisional（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/nz-gst-provisional/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs nz-gst-provisional --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
