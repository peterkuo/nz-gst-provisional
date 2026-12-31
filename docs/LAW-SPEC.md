# LAW-SPEC: New Zealand IRD 2026 GST (15%) & Provisional Tax Standard Uplift (`nz-gst-provisional`)

## 1. Metadata & Effective Window
- **App Slug**: `nz-gst-provisional`
- **Jurisdiction**: New Zealand (NZ — Inland Revenue / IRD)
- **Statute / Scheme**: Goods and Services Tax Act 1985 (15% GST, NZ$60,000 Registration Threshold) & Income Tax Act 2007 Part RC (NZ$5,000 Residual Income Tax Threshold, 105% Standard Uplift)
- **Active Law Window**: `2026-04-01` to `2027-03-31`
- **Review Due (`reviewDue`)**: `2027-04-01`
- **Currency & Rounding**: NZD (NZ$); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Inland Revenue (IRD New Zealand) | Registering for GST (15% Rate & NZ$60,000 12-Month Turnover Threshold) | https://www.ird.govt.nz/gst/registering-for-gst |
| S2 | Inland Revenue (IRD New Zealand) | Provisional Tax — NZ$5,000 Residual Income Tax (RIT) Threshold & 105% Standard Uplift Method | https://www.ird.govt.nz/income-tax/provisional-tax/provisional-tax-options/standard-option |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `amountNzd` | number | `>= 0` | `1000` | GST-exclusive (`add_gst`) or GST-inclusive (`extract_gst`) invoice amount. |
| `mode` | enum | `add_gst` \| `extract_gst` | `add_gst` | Direction of 15% GST calculation. |
| `annualTurnoverNzd` | number | `>= 0` | `65000` | 12-month taxable turnover checked against NZ$60,000 registration threshold. |
| `priorYearRitNzd` | number | `>= 0` | `10000` | Prior year Residual Income Tax (RIT); provisional tax required if `> NZ$5,000`. |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **GST (S1)**: Rate **`15%`** (`× 3/23` to extract from GST-inclusive price); mandatory registration when 12-month turnover **`> NZ$60,000`**.
2. **Provisional Tax (S2)**: Triggered strictly when `priorYearRitNzd > 5000` (`<= 5000` -> `$0`). Standard option = **`priorYearRitNzd × 1.05`** (typically 3 equal instalments).

### 3.3 Exact Calculation Algorithm
```text
if mode == 'add_gst':
  gstNzd = round2(amountNzd * 0.15); inclNzd = round2(amountNzd + gstNzd)
else:
  gstNzd = round2(amountNzd * 3 / 23); exclNzd = round2(amountNzd - gstNzd)
gstRegMandatory = (annualTurnoverNzd > 60000)
provisionalAnnualNzd = (priorYearRitNzd > 5000) ? round2(priorYearRitNzd * 1.05) : 0
instalment3Nzd = round2(provisionalAnnualNzd / 3)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Add 15% GST on NZ$1,000 excl -> GST NZ$150.00, incl NZ$1,150.00)**: `amountNzd=1000, mode=add_gst, gstNzd=150, inclNzd=1150` (S1).
2. **Case 2 (Extract 15% GST from NZ$1,150 incl -> GST NZ$150.00, excl NZ$1,000.00)**: `amountNzd=1150, mode=extract_gst, gstNzd=150, exclNzd=1000` (S1).
3. **Case 3 (Turnover NZ$65,000 > NZ$60,000 -> mandatory; NZ$55,000 <= NZ$60,000 -> optional)**: `turnover65kMandatory=true, turnover55kMandatory=false` (S1).
4. **Case 4 (Prior RIT NZ$5,000 exact -> NOT > $5,000 -> Provisional tax NZ$0)**: `priorYearRitNzd=5000, provisionalAnnualNzd=0` (S2).
5. **Case 5 (Prior RIT NZ$10,000 > NZ$5,000 -> 105% uplift = NZ$10,500/yr = NZ$3,500 per instalment)**: `priorYearRitNzd=10000, provisionalAnnualNzd=10500, instalment3Nzd=3500` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified NZ IRD 15% GST ($60,000 registration threshold) and provisional tax ($5,000 RIT threshold, 105% standard uplift) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (calc.js 15% GST, 3/23 extraction, $60k threshold, $5k RIT, 105% standard uplift); upgraded to R0-VERIFIED. | S1, S2 |
