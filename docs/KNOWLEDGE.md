# nz-gst-provisional 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `nz-gst-provisional` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 為紐西蘭（`NZ`）自僱者、自由接案者與小微商家提供零上傳、離線可用的 15% GST（`3/23` 拆稅與 `$60,000` 註冊門檻）與 IRD 預繳稅（`$5,000` RIT 門檻、Standard `+5%` 分期）即時試算工具。

### 🏛️ 不可動憲法原則
- 遵守 `webapp-kit/docs/TASTE.md`：極簡明快、零廉價 emoji 主圖示、等寬數字（`tabular-nums`）不抖動、首屏 1 秒可用、手機單手 ≥ 44×44px、零外部 CDN、零上傳隱私底線。
- **(A) 類硬地區限定（`data-region="NZ"`）**：介面與「？」說明頁清楚標示僅適用紐西蘭 IRD 稅制，附 2025–2026 官方常數與「非正式法律／稅務／財務意見」免責聲明。
- **雙導流按鈕**：`#moreApps` 固定放「？」彈窗底部；純個人試算工具依 R053 將 `#share` 放「？」彈窗頂端。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：Phase 2 產線規格「`nz-gst-provisional`，`data-region="NZ"`，NZ 15% GST (`3/23` extraction, `$60k` registration threshold) & IRD Provisional Tax (`$5k` RIT threshold, standard `+5%` uplift instalments)，`v001 · Beta`，UI 支援 `[en]`，不跑 `gh repo create`／`git push`，本機 commit 後待 GH 發布員統一發布。」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2027-01-01`｜`calculator-kit` BigInt 精確計算修正｜舊版 `calc.js` 以 IEEE-754 浮點 `Math.round((n + EPSILON) * 100) / 100` 計算，於 `.xx5` 臨界點（如 `$13.70 × 15% = 2.055`）會少算 1¢（得 `$2.05` 而非 `$2.06`）；換裝 `calculator-kit v1.1.0` BigInt `HALF_UP` 後完全根除。
- `2027-01-01`｜`$60,000` GST 註冊門檻法條差異｜IRD 簡介網頁口語寫「$60,000 or more」，但紐西蘭 **Goods and Services Tax Act 1985 s 51(1)(a)/(b)** 原文與 `docs/LAW-SPEC.md` 皆明定為「**exceeded $60,000**」（嚴格 `> $60,000`）；`v003` 依條文修正為 `> $60,000`，並對 `$60,000.00` 整顯示明確邊界警示文案（再多 1¢ 即強制註冊）。
- `2027-01-01`｜`localStorage` 雙鍵無損回退與 `history.mjs` 相容｜`v003` 寫入 `nz-gst-provisional.state.v2`（含 `schemaVersion: 2` 與 `revision`）並同步無損投影回原鍵 `nz-gst-provisional.state`，讓退回 `v002` 不遺失資料；且 `app.js` 嚴禁把 `localStorage` 當裸物件傳遞，必須直接寫 `localStorage.getItem/setItem/removeItem(...)` 以確保 `tools/history.mjs` 封存隔離 regex 正常改寫。
- `2026-12-27`｜分期尾差處理｜3 期（28 Aug / 15 Jan / 7 May）除不盡 1 分（如 `$5,250.01 / 3`）時採整分截斷並將餘數併入最後一期（P3），保證 `P1 + P2 + P3 === totalProv` 精確相等、不出現小數誤差；不等額時主摘要與 `#bdPerInst` 直接列出 `P1 + P2 + P3`。
- `2026-12-27`｜預繳稅日期預設假設｜分期日以紐西蘭最常見之 3 月 31 日標準會計年度（31 March balance date）為準：標準／1–2 個月 GST 為 `28 Aug / 15 Jan / 7 May`（3 期），6 個月 GST 為 `28 Oct / 7 May`（2 期）；非標準結算日須於 myIR 核對。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2027-01-01`｜薄配接層與保留既有視覺｜`calc-kit.js` + `calc-descriptor.js` 承接 100% 核心運算與驗證，`calc.js` 僅作薄配接並匯出字面量 `LAW_META`（供 `stability-lint` 靜態掃描與舊測試相容）；保留既有紙感 CSS 與雙分頁設計，不硬覆蓋 `calc-kit.css`，同步將 `#undoBtn` 補齊 `≥ 44×44px`。
- `2026-12-27`｜雙分頁切換（`15% GST & $60k` / `Provisional Tax`）｜主畫面採 80/20 雙頁籤切換而非同屏堆疊兩套長表單，讓手機 390×844 首屏立即可讀、零擁擠；Prior-2yr `+10%` 備援比例收進「？」彈窗設定區。

### 🚫 故意不做／已否決方案
- 不在首版納入個人所得稅累進稅率推算淨利反推 RIT，以免模糊「輸入已知去年 RIT 算預繳分期」的核心動線並增加多變數誤導風險。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
