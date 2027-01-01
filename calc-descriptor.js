'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "nz-gst-provisional",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "NZ",
    "jurisdiction": "NZ-National",
    "taxYear": 2026,
    "effectiveFrom": "2026-04-01",
    "effectiveTo": "2027-03-31",
    "reviewDue": "2027-04-01",
    "authority": "Inland Revenue (IRD New Zealand) · GST Act 1985 s 51 & Income Tax Act 2007 Part RC",
    "officialUrl": "https://www.ird.govt.nz/gst/registering-for-gst",
    "checkedAt": "2026-12-31",
    "timeZone": "Pacific/Auckland",
    "sources": [
      "Goods and Services Tax Act 1985 s 51 (15% GST, 3/23 extraction, > NZ$60,000 12-month taxable supplies threshold) — https://www.ird.govt.nz/gst/registering-for-gst",
      "Income Tax Act 2007 Part RC (NZ$5,000 Residual Income Tax threshold, 105% standard uplift, 110% prior-2yr fallback, < NZ$60,000 UOMI safe harbour) — https://www.ird.govt.nz/income-tax/provisional-tax/provisional-tax-options/standard-option"
    ],
    "exclusions": [
      "Non-standard balance dates, Ratio option, AIM option, and Estimation option are outside this standard 31 March balance date model"
    ],
    "assumptions": [
      "GST amounts rounded half-up to nearest NZ$0.01 (15% add or 3/23 extract)",
      "Standard 31 March balance date instalment dates: 28 Aug / 15 Jan / 7 May (3x) or 28 Oct / 7 May (2x for 6-monthly GST); remainder cents placed in final instalment for exact sum conservation"
    ]
  },
  "ruleSets": [
    {
      "id": "nz-2026-2027",
      "from": "2026-04-01",
      "toExclusive": "2027-04-01",
      "paramsRef": "nz2026"
    }
  ],
  "format": {
    "currency": "NZD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "amountNzd",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "1150.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "extract_gst",
        "add_gst"
      ],
      "default": "extract_gst",
      "privacy": "public",
      "required": true
    },
    {
      "id": "annualTurnoverNzd",
      "type": "money",
      "min": "0",
      "max": "50000000",
      "default": "48000.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "priorYearRitNzd",
      "type": "money",
      "min": "0",
      "max": "50000000",
      "default": "8000.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "gstFrequency",
      "type": "enum",
      "options": [
        "standard3",
        "sixMonthly2"
      ],
      "default": "standard3",
      "privacy": "public",
      "required": true
    },
    {
      "id": "upliftMode",
      "type": "enum",
      "options": [
        "standard5",
        "prior2yr10"
      ],
      "default": "standard5",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "gst-extract-1150",
      "kind": "synthetic",
      "values": {
        "amountNzd": "1150.00",
        "mode": "extract_gst",
        "annualTurnoverNzd": "48000.00",
        "priorYearRitNzd": "8000.00",
        "gstFrequency": "standard3",
        "upliftMode": "standard5"
      }
    },
    {
      "id": "prov-rit-10000-std",
      "kind": "synthetic",
      "values": {
        "amountNzd": "1000.00",
        "mode": "add_gst",
        "annualTurnoverNzd": "65000.00",
        "priorYearRitNzd": "10000.00",
        "gstFrequency": "standard3",
        "upliftMode": "standard5"
      }
    }
  ],
  "params": {
    "nz2026": {
      "gstRatePct": "15",
      "gstExtractNum": "3",
      "gstExtractDen": "23",
      "gstRegThresholdMinor": "6000000",
      "gstNearThresholdMinor": "5000000",
      "provRitThresholdMinor": "500000",
      "provSafeHarbourMinor": "6000000",
      "upliftFactors": {
        "standard5": {
          "pct": "105",
          "ratePct": "5"
        },
        "prior2yr10": {
          "pct": "110",
          "ratePct": "10"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "isAddGst",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        {
          "literal": "add_gst"
        }
      ]
    },
    {
      "id": "gstFromAdd",
      "op": "math.mulDivRound",
      "args": [
        "$in.amountNzd",
        "$p.gstRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "inclFromAdd",
      "op": "math.add",
      "args": [
        "$in.amountNzd",
        "$n.gstFromAdd"
      ]
    },
    {
      "id": "gstFromExtract",
      "op": "math.mulDivRound",
      "args": [
        "$in.amountNzd",
        "$p.gstExtractNum",
        "$p.gstExtractDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "exclFromExtract",
      "op": "math.sub",
      "args": [
        "$in.amountNzd",
        "$n.gstFromExtract"
      ]
    },
    {
      "id": "gstMinor",
      "op": "logic.if",
      "args": [
        "$n.isAddGst",
        "$n.gstFromAdd",
        "$n.gstFromExtract"
      ]
    },
    {
      "id": "exclMinor",
      "op": "logic.if",
      "args": [
        "$n.isAddGst",
        "$in.amountNzd",
        "$n.exclFromExtract"
      ]
    },
    {
      "id": "inclMinor",
      "op": "logic.if",
      "args": [
        "$n.isAddGst",
        "$n.inclFromAdd",
        "$in.amountNzd"
      ]
    },
    {
      "id": "gstRegMandatory",
      "op": "logic.gt",
      "args": [
        "$in.annualTurnoverNzd",
        "$p.gstRegThresholdMinor"
      ]
    },
    {
      "id": "gstRegExactAt60k",
      "op": "logic.eq",
      "args": [
        "$in.annualTurnoverNzd",
        "$p.gstRegThresholdMinor"
      ]
    },
    {
      "id": "gstRegApproaching",
      "op": "logic.gte",
      "args": [
        "$in.annualTurnoverNzd",
        "$p.gstNearThresholdMinor"
      ]
    },
    {
      "id": "gstRegRemRaw",
      "op": "math.sub",
      "args": [
        "$p.gstRegThresholdMinor",
        "$in.annualTurnoverNzd"
      ]
    },
    {
      "id": "gstRegRemainingMinor",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.gstRegRemRaw"
      ]
    },
    {
      "id": "gstRegExcessRaw",
      "op": "math.sub",
      "args": [
        "$in.annualTurnoverNzd",
        "$p.gstRegThresholdMinor"
      ]
    },
    {
      "id": "gstRegExcessMinor",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.gstRegExcessRaw"
      ]
    },
    {
      "id": "gstRegPctTenths",
      "op": "math.mulDivRound",
      "args": [
        "$in.annualTurnoverNzd",
        {
          "int": "1000"
        },
        "$p.gstRegThresholdMinor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "gstRegBarPctRaw",
      "op": "math.mulDivRound",
      "args": [
        "$in.annualTurnoverNzd",
        {
          "int": "100"
        },
        "$p.gstRegThresholdMinor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "gstRegBarPct",
      "op": "math.min",
      "args": [
        {
          "int": "100"
        },
        "$n.gstRegBarPctRaw"
      ]
    },
    {
      "id": "provRequired",
      "op": "logic.gt",
      "args": [
        "$in.priorYearRitNzd",
        "$p.provRitThresholdMinor"
      ]
    },
    {
      "id": "upliftFactorPct",
      "op": "lookup.exact",
      "args": [
        "$p.upliftFactors",
        "$in.upliftMode"
      ],
      "field": "pct"
    },
    {
      "id": "upliftRatePct",
      "op": "lookup.exact",
      "args": [
        "$p.upliftFactors",
        "$in.upliftMode"
      ],
      "field": "ratePct"
    },
    {
      "id": "provRawAnnual",
      "op": "math.mulDivRound",
      "args": [
        "$in.priorYearRitNzd",
        "$n.upliftFactorPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "provAnnualMinor",
      "op": "logic.if",
      "args": [
        "$n.provRequired",
        "$n.provRawAnnual",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "provUpliftRaw",
      "op": "math.sub",
      "args": [
        "$n.provAnnualMinor",
        "$in.priorYearRitNzd"
      ]
    },
    {
      "id": "provUpliftMinor",
      "op": "logic.if",
      "args": [
        "$n.provRequired",
        "$n.provUpliftRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "provHeadroomRaw",
      "op": "math.sub",
      "args": [
        "$p.provRitThresholdMinor",
        "$in.priorYearRitNzd"
      ]
    },
    {
      "id": "provHeadroomMinor",
      "op": "logic.if",
      "args": [
        "$n.provRequired",
        {
          "int": "0"
        },
        "$n.provHeadroomRaw"
      ]
    },
    {
      "id": "provOver5kRaw",
      "op": "math.sub",
      "args": [
        "$in.priorYearRitNzd",
        "$p.provRitThresholdMinor"
      ]
    },
    {
      "id": "provOver5kMinor",
      "op": "logic.if",
      "args": [
        "$n.provRequired",
        "$n.provOver5kRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "safeHarbourEligible",
      "op": "logic.lt",
      "args": [
        "$in.priorYearRitNzd",
        "$p.provSafeHarbourMinor"
      ]
    },
    {
      "id": "isSixMonthly",
      "op": "logic.eq",
      "args": [
        "$in.gstFrequency",
        {
          "literal": "sixMonthly2"
        }
      ]
    },
    {
      "id": "instCount",
      "op": "logic.if",
      "args": [
        "$n.isSixMonthly",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "inst3Base",
      "op": "math.divRound",
      "args": [
        "$n.provAnnualMinor",
        {
          "int": "3"
        }
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "inst3TwoBase",
      "op": "math.mul",
      "args": [
        "$n.inst3Base",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "inst3Final",
      "op": "math.sub",
      "args": [
        "$n.provAnnualMinor",
        "$n.inst3TwoBase"
      ]
    },
    {
      "id": "inst2Base",
      "op": "math.divRound",
      "args": [
        "$n.provAnnualMinor",
        {
          "int": "2"
        }
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "inst2Final",
      "op": "math.sub",
      "args": [
        "$n.provAnnualMinor",
        "$n.inst2Base"
      ]
    },
    {
      "id": "inst1Minor",
      "op": "logic.if",
      "args": [
        "$n.isSixMonthly",
        "$n.inst2Base",
        "$n.inst3Base"
      ]
    },
    {
      "id": "inst2Minor",
      "op": "logic.if",
      "args": [
        "$n.isSixMonthly",
        "$n.inst2Final",
        "$n.inst3Base"
      ]
    },
    {
      "id": "inst3Minor",
      "op": "logic.if",
      "args": [
        "$n.isSixMonthly",
        {
          "int": "0"
        },
        "$n.inst3Final"
      ]
    },
    {
      "id": "instSum12",
      "op": "math.add",
      "args": [
        "$n.inst1Minor",
        "$n.inst2Minor"
      ]
    },
    {
      "id": "instSumTotal",
      "op": "math.add",
      "args": [
        "$n.instSum12",
        "$n.inst3Minor"
      ]
    }
  ],
  "outputs": [
    {
      "id": "exclMinor",
      "ref": "$n.exclMinor",
      "type": "money"
    },
    {
      "id": "gstMinor",
      "ref": "$n.gstMinor",
      "type": "money"
    },
    {
      "id": "inclMinor",
      "ref": "$n.inclMinor",
      "type": "money"
    },
    {
      "id": "gstRegMandatory",
      "ref": "$n.gstRegMandatory",
      "type": "boolean"
    },
    {
      "id": "gstRegExactAt60k",
      "ref": "$n.gstRegExactAt60k",
      "type": "boolean"
    },
    {
      "id": "gstRegApproaching",
      "ref": "$n.gstRegApproaching",
      "type": "boolean"
    },
    {
      "id": "gstRegRemainingMinor",
      "ref": "$n.gstRegRemainingMinor",
      "type": "money"
    },
    {
      "id": "gstRegExcessMinor",
      "ref": "$n.gstRegExcessMinor",
      "type": "money"
    },
    {
      "id": "gstRegPctTenths",
      "ref": "$n.gstRegPctTenths",
      "type": "decimal",
      "scale": 1
    },
    {
      "id": "gstRegBarPct",
      "ref": "$n.gstRegBarPct",
      "type": "integer"
    },
    {
      "id": "provRequired",
      "ref": "$n.provRequired",
      "type": "boolean"
    },
    {
      "id": "upliftRatePct",
      "ref": "$n.upliftRatePct",
      "type": "integer"
    },
    {
      "id": "provAnnualMinor",
      "ref": "$n.provAnnualMinor",
      "type": "money"
    },
    {
      "id": "provUpliftMinor",
      "ref": "$n.provUpliftMinor",
      "type": "money"
    },
    {
      "id": "provHeadroomMinor",
      "ref": "$n.provHeadroomMinor",
      "type": "money"
    },
    {
      "id": "provOver5kMinor",
      "ref": "$n.provOver5kMinor",
      "type": "money"
    },
    {
      "id": "safeHarbourEligible",
      "ref": "$n.safeHarbourEligible",
      "type": "boolean"
    },
    {
      "id": "instCount",
      "ref": "$n.instCount",
      "type": "integer"
    },
    {
      "id": "inst1Minor",
      "ref": "$n.inst1Minor",
      "type": "money"
    },
    {
      "id": "inst2Minor",
      "ref": "$n.inst2Minor",
      "type": "money"
    },
    {
      "id": "inst3Minor",
      "ref": "$n.inst3Minor",
      "type": "money"
    },
    {
      "id": "instSumTotal",
      "ref": "$n.instSumTotal",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "gstMinor",
          "provAnnualMinor"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "chart"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "gst",
      "prov"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "NZ-LAW-01-ADD-GST-1000",
      "NZ-LAW-02-EXTRACT-GST-1150",
      "NZ-LAW-03A-TURNOVER-65000",
      "NZ-LAW-03B-TURNOVER-55000",
      "NZ-LAW-03C-TURNOVER-60000-EXACT",
      "NZ-LAW-04-RIT-5000-EXACT",
      "NZ-LAW-05-RIT-10000-STD",
      "NZ-HIST-FLOAT-1370-HALF-UP",
      "NZ-HIST-PROV-500001-CENT-RECONCILE",
      "NZ-PROV-6MO-8000",
      "NZ-PROV-PRIOR2YR-60000-SAFE-HARBOUR"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
