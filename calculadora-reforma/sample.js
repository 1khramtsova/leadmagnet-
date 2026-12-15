/* ---------------------------------------------------------------
   Calculadora da Reforma 2027 — sample.js

   The fictional sample store from the research outline, as calculator
   inputs. The proof strip on the first screen is the real output of
   calc.js on these inputs (app.js computes it on load; the numbers typed
   in index.html are only the no-JS fallback and a test keeps them equal).

   These are sample INPUTS, not tax rates: rates live in rates.js.

   Store: «utilidades domésticas e organização», São Paulo, only Mercado
   Livre, B2C. R$ 300.000 a month (R$ 3,6 million in 12 months: exactly the
   Simples sublimit). 180 SKUs, about 2.500 orders a month, 60% through Full.
   Purchases R$ 135.000 a month: R$ 94.500 from regular-regime distributors,
   R$ 40.500 from Simples factories. Mercado Livre invoices R$ 87.000
   (sale fee 16% = 48.000, shipping 8% = 24.000, ads 5% = 15.000).
   ICMS 18% on sales and on purchase invoices.
   --------------------------------------------------------------- */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.REFORMA_SAMPLE = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var store = {
    revenue: 300000,
    rbt12: 3600000,
    icmsSale: 0.18,
    icmsPurchase: 0.18,
    purchasesRegular: 94500,
    purchasesSimples: 40500,
    mlInvoices: 87000,
    mlFreight: 24000,
    commission: 0.16
  };

  function version(regime, changes) {
    var v = { regime: regime };
    var k;
    for (k in store) v[k] = store[k];
    for (k in (changes || {})) v[k] = changes[k];
    return v;
  }

  return {
    store: store,
    versions: {
      /* 1. Simples Nacional, Anexo I, everything in the DAS */
      simples: version("simples", { anexo: "I" }),
      /* 2. Lucro Presumido, 70% of purchases from suppliers that give full credit */
      presumido: version("presumido"),
      /* 3. Lucro Real, same purchases */
      real: version("real"),
      /* 4. Lucro Presumido, every purchase from Simples suppliers */
      presumidoSoSimples: version("presumido", { purchasesRegular: 0, purchasesSimples: 135000 }),
      /* 5. Lucro Presumido with direct import: the R$ 40.500 bought from Simples
            factories is replaced by an import with customs value R$ 40.000.
            Import duty 18% and IPI R$ 3.068 (6,5% × 47.200) are example inputs. */
      presumidoImportacao: version("presumido", {
        purchasesSimples: 0,
        import: { customsValue: 40000, dutyRate: 0.18, otherCharges: 0, ipiToday: 3068, ncmOnZfmList: "nao_sei" }
      }),
      /* extra, not in the outline's five: Simples with IBS/CBS outside the DAS */
      hibrido: version("hibrido", { anexo: "I" })
    }
  };
});
