/* ---------------------------------------------------------------
   Calculadora da Reforma 2027 — calc.js

   The pure calculation, by regime. No DOM, no dates, no I/O: it runs in the
   browser (window.REFORMA_CALC) and in node (require), so
   tests/calculadora-reforma/calc.test.js can check it against a hand
   calculation.

   Every rate comes from rates.js. This file holds no tax number: the only
   literals are 0, 1 and 100 (to turn a share into percentage points).

   Sign convention: diff > 0 means the seller PAYS MORE from 1 Jan 2027;
   diff < 0 means the seller pays less.

   [CONTADOR #n] = formula or assumption on the accountant's sign-off list
   (research/calculadora-reforma/outline.md). None of this is signed yet.

   Notation used in the comments (same as the outline):
     R   revenue of the month (sum of invoices to buyers)
     i   effective ICMS rate on sales        ic  ICMS rate on purchase invoices
     B   R × (1 − i), the price without ICMS
     s   CBS + IBS charged «por fora» in 2027 (10,4% + 0,1%)
     Tg  purchases from regular-regime suppliers (invoice total)
     Ts  purchases from Simples suppliers        k   credit % on their invoices
     Tm  Mercado Livre invoices of the month (fee, shipping, ads, Full)
   --------------------------------------------------------------- */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./rates.js"));
  else root.REFORMA_CALC = factory(root.REFORMA_RATES);
})(typeof globalThis !== "undefined" ? globalThis : this, function (DEFAULT_RATES) {
  "use strict";

  var REGIMES = ["mei", "simples", "hibrido", "presumido", "real"];
  var GENERAL = { presumido: true, real: true };
  var IN_SIMPLES = { simples: true, hibrido: true };

  function isNum(x) { return typeof x === "number" && isFinite(x); }
  function n0(x) { return isNum(x) ? x : 0; }

  /* CBS + IBS charged on top of the net price in 2027–2028.
     [CONTADOR #3] reference 10,5% − 0,1 = CBS 10,4%; + IBS 0,1% = 10,5%. */
  function outsideRate(rates) {
    return rates.cbs.reference.value - rates.cbs.reduction2027_2028.value + rates.ibs.rate2027_2028.value;
  }

  /* Split an invoice total into net price, CBS+IBS and ICMS, in 2027.
     [CONTADOR #4, #5]
     reading "dentro" (default, the states' reading): CBS/IBS are inside the
       ICMS base. total = net × (1 + s) ÷ (1 − icms)
       → net = total × (1 − icms) ÷ (1 + s); ICMS = icms × total.
     reading "fora" (switch): CBS/IBS are outside the ICMS base.
       total = net ÷ (1 − icms) + s × net
       → net = total ÷ (1 ÷ (1 − icms) + s); ICMS = net × icms ÷ (1 − icms). */
  function splitInvoice(total, icms, s, reading) {
    var net, icmsValue;
    if (reading === "fora") {
      net = total / (1 / (1 - icms) + s);
      icmsValue = net * icms / (1 - icms);
    } else {
      net = total * (1 - icms) / (1 + s);
      icmsValue = icms * total;
    }
    return { net: net, cbsIbs: s * net, icms: icmsValue };
  }

  /* Simples: effective rate = (RBT12 × nominal − deduction) ÷ RBT12. [CONTADOR #1]
     Returns null above the last band (over the Simples limit). */
  function simplesEffective(rbt12, bands) {
    if (!(rbt12 > 0)) {
      return { band: 1, nominal: bands[0].rate, deduct: bands[0].deduct, effective: bands[0].rate, cbsIbsShare: bands[0].cbsIbsShare, icmsShare: bands[0].icmsShare || 0 };
    }
    for (var j = 0; j < bands.length; j++) {
      if (rbt12 <= bands[j].upTo) {
        return {
          band: j + 1, nominal: bands[j].rate, deduct: bands[j].deduct,
          effective: (rbt12 * bands[j].rate - bands[j].deduct) / rbt12,
          cbsIbsShare: bands[j].cbsIbsShare,
          icmsShare: bands[j].icmsShare || 0
        };
      }
    }
    return null;
  }

  function simplesTables(rates, anexo) {
    var a = anexo === "II" ? rates.simples.anexoII : rates.simples.anexoI;
    return { y2026: a.y2026.value, y2027: a.y2027.value };
  }

  /* ---------- input ---------- */
  function normalize(input) {
    input = input || {};
    var im = input.import || null;
    var sc = input.scenarios || {};
    var sw = input.switches || {};
    return {
      regime: input.regime,
      revenue: input.revenue,
      rbt12: input.rbt12,
      anexo: input.anexo === "II" ? "II" : "I",
      icmsSale: input.icmsSale,
      icmsPurchase: input.icmsPurchase,
      purchasesRegular: n0(input.purchasesRegular),
      purchasesSimples: n0(input.purchasesSimples),
      simplesCreditRate: input.simplesCreditRate,
      mlInvoices: n0(input.mlInvoices),
      mlFreight: n0(input.mlFreight),
      commission: isNum(input.commission) ? input.commission : null,
      import: im && n0(im.customsValue) > 0 ? {
        customsValue: im.customsValue,
        dutyRate: n0(im.dutyRate),
        otherCharges: n0(im.otherCharges),
        ipiToday: n0(im.ipiToday),
        ncmOnZfmList: im.ncmOnZfmList === "sim" || im.ncmOnZfmList === "nao" ? im.ncmOnZfmList : "nao_sei"
      } : null,
      scenarios: {
        purchasesTotal: n0(sc.purchasesTotal),
        supplierRaise: n0(sc.supplierRaise),
        marketplaceInvoices: n0(sc.marketplaceInvoices),
        marketplaceRaise: n0(sc.marketplaceRaise)
      },
      switches: { icmsBaseOutside: !!sw.icmsBaseOutside, mlNoCredit: !!sw.mlNoCredit, cide: !!sw.cide }
    };
  }

  function validate(inp, rates) {
    var e = [];
    if (REGIMES.indexOf(inp.regime) < 0) return ["regime_required"];
    if (!(inp.revenue > 0)) e.push("revenue_required");
    if (IN_SIMPLES[inp.regime]) {
      if (!(inp.rbt12 > 0)) e.push("rbt12_required");
      else if (inp.rbt12 > rates.simples.limit.value) e.push("over_simples_limit");
    }
    if (GENERAL[inp.regime]) {
      if (!isNum(inp.icmsSale) || inp.icmsSale < 0 || inp.icmsSale >= 1) e.push("icms_sale_required");
    }
    if (inp.regime === "hibrido" && inp.purchasesRegular > 0) {
      if (!isNum(inp.icmsPurchase) || inp.icmsPurchase < 0 || inp.icmsPurchase >= 1) e.push("icms_purchase_required");
    }
    if (isNum(inp.icmsPurchase) && (inp.icmsPurchase < 0 || inp.icmsPurchase >= 1)) e.push("icms_purchase_invalid");
    if (inp.commission !== null && (inp.commission < 0 || inp.commission >= 1)) e.push("commission_invalid");
    if (inp.purchasesRegular < 0 || inp.purchasesSimples < 0 || inp.mlInvoices < 0 || inp.mlFreight < 0) e.push("negative_amount");
    return e;
  }

  /* ---------- import block (any regime) [CONTADOR #9] ----------
     Today: PIS/Cofins-Importação × customs value. A cost for MEI, Simples,
       Simples híbrido and Lucro Presumido; paid and credited (net 0) in the
       Lucro Real.
     2027: CBS + IBS × (customs value + import duty + other charges),
       LC 214 art. 69. Fully credited in the regular regime (Presumido, Real,
       Simples híbrido); a cost for MEI and Simples with everything in the DAS.
     IPI: the amount the seller pays today. 2027: zero if the NCM is NOT on
       the Zona Franca list; unchanged if it is; if the seller does not know,
       it stays in the number (we do not promise the saving) and the possible
       saving is reported apart. */
  function importBlock(inp, rates) {
    var im = inp.import;
    if (!im) return null;
    var s = outsideRate(rates);
    var paidToday = rates.pisCofins.importacao.value * im.customsValue;
    var base2027 = im.customsValue * (1 + im.dutyRate) + im.otherCharges;
    var paid2027 = s * base2027;
    var creditToday = inp.regime === "real";
    var credit2027 = inp.regime === "real" || inp.regime === "presumido" || inp.regime === "hibrido";
    var costToday = creditToday ? 0 : paidToday;
    var cost2027 = credit2027 ? 0 : paid2027;
    var ipi2027 = im.ncmOnZfmList === "nao" ? 0 : im.ipiToday;
    return {
      paidToday: paidToday, costToday: costToday, creditToday: creditToday,
      base2027: base2027, paid2027: paid2027, cost2027: cost2027, credit2027: credit2027,
      ipiToday: im.ipiToday, ipi2027: ipi2027,
      ipiSavingIfNotOnList: im.ncmOnZfmList === "nao_sei" ? im.ipiToday : 0,
      ncmOnZfmList: im.ncmOnZfmList,
      today: costToday + im.ipiToday,
      y2027: cost2027 + ipi2027,
      diff: (cost2027 + ipi2027) - (costToday + im.ipiToday)
    };
  }

  /* ---------- regular-regime credits in 2027 [CONTADOR #7] ---------- */
  function credits2027(inp, rates, opt, s) {
    var reading = opt.icmsBaseOutside ? "fora" : "dentro";
    var ic = isNum(inp.icmsPurchase) ? inp.icmsPurchase : n0(inp.icmsSale);
    var k = isNum(inp.simplesCreditRate) ? inp.simplesCreditRate : rates.credits.simplesSupplier.value;
    /* regular-regime supplier keeps the invoice total; credit = the CBS+IBS in it */
    var buy = splitInvoice(inp.purchasesRegular, ic, s, reading);
    /* Simples supplier: only the CBS+IBS paid inside its DAS, k × invoice (LC 214 art. 47 §9) */
    var simples = inp.purchasesSimples * k;
    /* Mercado Livre invoices: a service, 5% of local tax inside, total unchanged.
       Assumption: every charge gives credit. Switch mlNoCredit = none does. */
    var ml = opt.mlNoCredit ? 0 : inp.mlInvoices * (1 - rates.credits.mlLocalTaxInside.value) * s / (1 + s);
    return {
      regular: buy.cbsIbs, simples: simples, ml: ml,
      total: buy.cbsIbs + simples + ml,
      icmsPurchase: ic, simplesCreditRate: k,
      /* ICMS credit on purchases: today ic × Tg; changes only in the "fora" reading */
      icmsCreditToday: ic * inp.purchasesRegular, icmsCredit2027: buy.icms
    };
  }

  /* ---------- one pass, with a given set of switches ---------- */
  function core(inp, rates, opt) {
    var s = outsideRate(rates);
    var R = inp.revenue;
    var out = { lines: {}, warnings: [] };
    var c = inp.commission === null ? 0 : inp.commission;

    if (inp.regime === "mei") {
      /* [CONTADOR #2] the tax part of the DAS-MEI, commerce: today R$ 1,00 of
         ICMS; 2027: ICMS + CBS + IBS. The INSS part follows the minimum wage
         and is not part of the reform. */
      out.today = rates.mei.icmsToday.value;
      out.y2027 = rates.mei.icms2027.value + rates.mei.cbs2027.value + rates.mei.ibs2027.value;
      out.priceFactor = 1 - c;
      return finish(out, R);
    }

    if (inp.regime === "simples" || inp.regime === "hibrido") {
      var t = simplesTables(rates, inp.anexo);
      var e26 = simplesEffective(inp.rbt12, t.y2026);
      var e27 = simplesEffective(inp.rbt12, t.y2027);
      out.simples = {
        anexo: inp.anexo, band: e27.band,
        nominal2026: e26.nominal, nominal2027: e27.nominal, deduct: e27.deduct,
        effective2026: e26.effective, effective2027: e27.effective,
        das2026: R * e26.effective, das2027: R * e27.effective,
        cbsIbsShare: e27.cbsIbsShare,
        /* what a business customer in the regular regime takes as credit, % of the invoice */
        buyerCreditRate: e27.effective * e27.cbsIbsShare,
        aboveSublimit: inp.rbt12 > rates.simples.sublimit.value
      };
      if (out.simples.aboveSublimit) out.warnings.push("above_sublimit");
      out.today = out.simples.das2026;

      if (inp.regime === "simples") {
        /* [CONTADOR #1] same table in 2027–2028 (bands 1–5); 6th band 0,1 point lower */
        out.y2027 = out.simples.das2027;
        out.priceFactor = 1 - e27.effective - c;
        return finish(out, R);
      }

      /* Simples híbrido [CONTADOR #8]: the DAS loses its CBS+IBS share; CBS/IBS
         are paid outside, as in the regular regime, with credits.
         BASE (changed 16/12/2026 after the reviewers' note): LC 214 art. 12
         §2º V keeps the ICMS charged on the operation out of the CBS/IBS base
         until 2032, for every taxpayer. A Simples company pays its ICMS inside
         the DAS, so the ICMS of the sale is DAS × ICMS share (Anexo XVIII/XIX),
         and the same split as the regular regime applies:
           R = net × (1 + s) ÷ (1 − icmsInDas)  →  debit = s × net.
         Before this change the debit was s ÷ (1 + s) × R, with no ICMS taken
         out: CBS on top of ICMS, unlike Presumido and Real.
         In the 6th band the ICMS is paid outside the DAS at the state rate, which
         this calculator does not ask for: nothing is excluded there, so the
         result is on the high side (the page already warns above the sublimit).
         The DAS stays calculated on R. The accountant confirms both. */
      var dasPart = out.simples.das2027 * (1 - e27.cbsIbsShare);
      var icmsInDas = e27.effective * e27.icmsShare;
      var saleH = splitInvoice(R, icmsInDas, s, "dentro");
      var debitH = saleH.cbsIbs;
      var crH = credits2027(inp, rates, opt, s);
      out.simples.icmsInDas = icmsInDas;
      out.general = { debit: debitH, net: saleH.net, credits: crH, cbsIbsNet: debitH - crH.total, dasPart: dasPart };
      if (out.general.cbsIbsNet < 0) out.warnings.push("credit_exceeds_debit");
      out.y2027 = dasPart + out.general.cbsIbsNet;
      out.icmsEffect = 0; /* a Simples company takes no ICMS credit either way */
      /* each extra real of price: CBS/IBS take s × net-per-real, the DAS (without its CBS share) and the fee take the rest */
      out.priceFactor = 1 - s * saleH.net / R - e27.effective * (1 - e27.cbsIbsShare) - c;
      return finish(out, R);
    }

    /* Lucro Presumido and Lucro Real */
    var i = inp.icmsSale;
    var B = R * (1 - i);
    var reading = opt.icmsBaseOutside ? "fora" : "dentro";
    var sale = splitInvoice(R, i, s, reading);
    var cr = credits2027(inp, rates, opt, s);

    if (inp.regime === "presumido") {
      /* [CONTADOR #6] today: 3,65% on the price without ICMS, no credits */
      out.todayDetail = { base: B, debit: rates.pisCofins.presumido.value * B, creditBase: 0, credit: 0 };
    } else {
      /* [CONTADOR #6] today: 9,25% × B − 9,25% × (purchases without ICMS + sale freight).
         Purchases from Simples suppliers enter at the invoice total. Credit on the
         marketplace commission today = 0 (Receita Federal's position, contested). */
      var pc = rates.pisCofins.real.value;
      var creditBase = inp.purchasesRegular * (1 - cr.icmsPurchase) + inp.purchasesSimples + inp.mlFreight;
      out.todayDetail = { base: B, debit: pc * B, creditBase: creditBase, credit: pc * creditBase };
      if (inp.mlFreight > inp.mlInvoices) out.warnings.push("freight_above_invoices");
    }
    out.today = out.todayDetail.debit - out.todayDetail.credit;
    if (out.today < 0) out.warnings.push("credit_exceeds_debit_today");

    /* 2027: debit = CBS+IBS on the net price; price to the buyer unchanged */
    out.general = { debit: sale.cbsIbs, net: sale.net, credits: cr, cbsIbsNet: sale.cbsIbs - cr.total, reading: reading };
    if (out.general.cbsIbsNet < 0) out.warnings.push("credit_exceeds_debit");
    out.y2027 = out.general.cbsIbsNet;

    /* ICMS moves only in the "fora" reading: less ICMS on the sale, less ICMS
       credit on purchases from regular-regime suppliers. [CONTADOR #5] */
    out.icms = {
      saleToday: i * R, sale2027: sale.icms,
      creditToday: cr.icmsCreditToday, credit2027: cr.icmsCredit2027
    };
    out.icmsEffect = (sale.icms - i * R) - (cr.icmsCredit2027 - cr.icmsCreditToday);

    /* [CONTADOR #12] each extra real of price leaves net-per-real − commission */
    out.priceFactor = sale.net / R - c;
    return finish(out, R);
  }

  function finish(out, R) {
    out.icmsEffect = n0(out.icmsEffect);
    out.diff = out.y2027 - out.today + out.icmsEffect;
    return out;
  }

  /* ---------- public: compute ---------- */
  function compute(input, rates) {
    rates = rates || DEFAULT_RATES;
    var inp = normalize(input);
    var errors = validate(inp, rates);
    if (errors.length) return { ok: false, errors: errors, regime: inp.regime };

    var R = inp.revenue;
    var sw = inp.switches;
    var general = !!GENERAL[inp.regime];
    var takesCredit = general || inp.regime === "hibrido";

    var base = core(inp, rates, { icmsBaseOutside: false, mlNoCredit: false });
    var cur = core(inp, rates, {
      icmsBaseOutside: general && sw.icmsBaseOutside,
      mlNoCredit: takesCredit && sw.mlNoCredit
    });

    var imp = importBlock(inp, rates);
    var impDiff = imp ? imp.diff : 0;

    /* scenario lines for MEI and Simples: the seller's own what-ifs */
    var scen = null;
    if (inp.regime === "mei" || inp.regime === "simples") {
      scen = {
        supplier: inp.scenarios.purchasesTotal * inp.scenarios.supplierRaise,
        marketplace: inp.scenarios.marketplaceInvoices * inp.scenarios.marketplaceRaise
      };
      scen.total = scen.supplier + scen.marketplace;
    }

    /* switches: what each one would change, whether it is on or not */
    var switches = {
      icmsBaseOutside: general ? {
        on: sw.icmsBaseOutside,
        effect: core(inp, rates, { icmsBaseOutside: true, mlNoCredit: false }).diff - base.diff
      } : null,
      mlNoCredit: takesCredit ? {
        on: sw.mlNoCredit,
        effect: core(inp, rates, { icmsBaseOutside: false, mlNoCredit: true }).diff - base.diff
      } : null,
      /* CIDE-Digital: law since 15/12/2026 (Lei 15.588/2026), owed by the platform. 5% × the platform's fee on the sales,
         passed on in full (worst case). Needs the sale fee %. */
      cide: {
        on: sw.cide,
        effect: inp.commission === null ? null
          : rates.cideDigital.rate.value * rates.cideDigital.passThrough.value * inp.commission * R
      }
    };
    var cideOn = switches.cide.on && switches.cide.effect !== null ? switches.cide.effect : 0;

    var mainDiff = cur.diff;
    var total = mainDiff + impDiff + (scen ? scen.total : 0) + cideOn;
    var baseTotal = base.diff + impDiff;

    /* the price that keeps the margin [CONTADOR #12]
       simplification: no IRPJ/CSLL, no effect on volume, no credit on the extra fee */
    var price;
    if (total === 0) price = { pct: 0, factor: cur.priceFactor, needs: null };
    else if (inp.commission === null) price = { pct: null, factor: null, needs: "commission" };
    else if (!(cur.priceFactor > 0)) price = { pct: null, factor: cur.priceFactor, needs: "factor" };
    else price = { pct: total / (R * cur.priceFactor), factor: cur.priceFactor, needs: null };

    var result = {
      ok: true, errors: [], regime: inp.regime, revenue: R,
      warnings: cur.warnings,
      /* the tax on the sale that the reform moves: today vs from 1 Jan 2027 */
      today: cur.today,
      y2027: cur.y2027,
      icmsEffect: cur.icmsEffect,
      diff: { perMonth: mainDiff, points: mainDiff / R * 100 },
      /* same thing with every switch off: the law-based reading */
      base: { today: base.today, y2027: base.y2027, perMonth: base.diff, points: base.diff / R * 100, total: baseTotal },
      total: { perMonth: total, points: total / R * 100 },
      price: price,
      simples: cur.simples || null,
      todayDetail: cur.todayDetail || null,
      general: cur.general || null,
      icms: cur.icms || null,
      import: imp,
      scenarios: scen,
      switches: switches,
      anySwitchOn: !!((switches.icmsBaseOutside && switches.icmsBaseOutside.on)
        || (switches.mlNoCredit && switches.mlNoCredit.on) || cideOn),
      purchases: null
    };

    if (general) result.purchases = purchaseRule(inp, rates, cur, sw);
    return result;
  }

  /* ---------- the purchasing rule, as numbers [CONTADOR #7, arithmetic is ours] ----------
     breakEvenShare: the share of purchases from regular-regime suppliers at
       which 2027 costs the same as today (same purchase total, same switches).
       The difference is linear in that share, so two passes are enough.
     supplierPremium: how much more a regular-regime supplier can charge on the
       invoice than a Simples supplier for the same net cost, counting ONLY the
       CBS/IBS credit (the ICMS credit already works this way today):
       Tg × (1 − cbsShare) = Ts × (1 − k). */
  function purchaseRule(inp, rates, cur, sw) {
    var T = inp.purchasesRegular + inp.purchasesSimples;
    var opt = { icmsBaseOutside: sw.icmsBaseOutside, mlNoCredit: sw.mlNoCredit };
    var cbsShare = inp.purchasesRegular > 0
      ? cur.general.credits.regular / inp.purchasesRegular
      : splitInvoice(1, cur.general.credits.icmsPurchase, outsideRate(rates), opt.icmsBaseOutside ? "fora" : "dentro").cbsIbs;
    var out = {
      total: T,
      currentShare: T > 0 ? inp.purchasesRegular / T : null,
      breakEvenShare: null, allSimplesDiff: null, allRegularDiff: null,
      supplierPremium: (1 - cur.general.credits.simplesCreditRate) / (1 - cbsShare) - 1
    };
    if (!(T > 0)) return out;
    var a = clone(inp); a.purchasesRegular = 0; a.purchasesSimples = T;
    var b = clone(inp); b.purchasesRegular = T; b.purchasesSimples = 0;
    var d0 = core(a, rates, opt).diff, d1 = core(b, rates, opt).diff;
    out.allSimplesDiff = d0; out.allRegularDiff = d1;
    if (d0 !== d1) out.breakEvenShare = d0 / (d0 - d1);
    return out;
  }

  function clone(o) {
    var c = {};
    for (var key in o) if (Object.prototype.hasOwnProperty.call(o, key)) c[key] = o[key];
    return c;
  }

  return {
    REGIMES: REGIMES,
    compute: compute,
    simplesEffective: simplesEffective,
    splitInvoice: splitInvoice,
    outsideRate: outsideRate
  };
});
