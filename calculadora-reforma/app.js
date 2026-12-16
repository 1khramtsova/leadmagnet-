/* ---------------------------------------------------------------
   Calculadora da Reforma 2027 — app.js

   The page's UI: regime → numbers → form → result. It only reads inputs,
   calls REFORMA_CALC.compute() and prints what comes back. No tax number
   is typed here: rates, thresholds and dates come from rates.js, and every
   rate shown in a sentence is formatted from it.

   [CONTADOR #n] = text or assumption on the accountant's sign-off list
   (research/calculadora-reforma/outline.md). [BRIDGE] = the point where the
   calculator stops and only market data can answer (no product claim there).
   --------------------------------------------------------------- */
(function () {
  "use strict";
  var RATES = window.REFORMA_RATES, CALC = window.REFORMA_CALC, SAMPLE = window.REFORMA_SAMPLE;
  if (!RATES || !CALC) return;

  var SLUG = "calculadora-reforma";
  var MATERIAL = "Calculadora da Reforma 2027"; /* goes into the WhatsApp phrase: do not change */

  /* ---------- formatters ---------- */
  var nf0 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
  var nf2 = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function nf(x, d) { return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(x); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  /* R$ without cents; small amounts (the MEI's R$ 1,00) keep the cents */
  function brl(x) {
    var a = Math.abs(x);
    if (a > 0 && a < 100) return "R$ " + nf2.format(a);
    return "R$ " + nf0.format(Math.round(a));
  }
  function signed(x) {
    var r = Math.abs(x) < 100 ? Math.round(x * 100) / 100 : Math.round(x);
    if (r === 0) return "R$ 0";
    return (r < 0 ? "− " : "+ ") + brl(x);
  }
  function pct(x, d) { return nf(x * 100, d === undefined ? 2 : d) + "%"; }
  /* points of revenue, with sign: «− 0,48 ponto percentual» */
  function points(x) { var a = Math.abs(x); return (x > 0 ? "+ " : "− ") + nf(a, 2) + (a >= 2 ? " pontos percentuais" : " ponto percentual"); }
  /* an effective Simples rate: 11,875% · 8,50% (third decimal only when it exists) */
  function eff(x) { var p = Math.round(x * 100000) / 1000; return nf(p, Math.abs(p * 100 - Math.round(p * 100)) > 1e-9 ? 3 : 2) + "%"; }
  /* a rate as the law writes it: 10,4% · 3,65% · 0,1% */
  function rate(x) {
    var p = Math.round(x * 1000000) / 10000, d = 0;
    while (d < 3 && Math.abs(p * Math.pow(10, d) - Math.round(p * Math.pow(10, d))) > 1e-9) d++;
    return nf(p, d) + "%";
  }
  var MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function dShort(iso) { var p = iso.split("-"); return (+p[2] === 1 ? "1º" : +p[2]) + "/" + (+p[1]) + "/" + p[0]; }
  function dLong(iso) { var p = iso.split("-"); return (+p[2] === 1 ? "1º" : +p[2]) + " de " + MONTHS[+p[1] - 1] + " de " + p[0]; }
  function dMonth(iso) { var p = iso.split("-"); return MONTHS[+p[1] - 1] + " de " + p[0]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* values from rates.js used in sentences */
  var S = CALC.outsideRate(RATES);
  var CBS = RATES.cbs.reference.value - RATES.cbs.reduction2027_2028.value;
  var IBS = RATES.ibs.rate2027_2028.value;
  var D = RATES.dates;
  var START = dLong(D.start.value), START_SHORT = dShort(D.start.value);
  var CHECKED = dShort(RATES.meta.checkedOn);
  var Y0 = D.start.value.slice(0, 4), Y1 = D.testRatesUntil.value.slice(0, 4);
  var YEAR_NOW = String(+Y0 - 1);
  var PHASE = RATES.icmsPhaseOut.value;
  var SUBLIMIT = RATES.simples.sublimit.value, LIMIT = RATES.simples.limit.value;
  function millions(x) { return "R$ " + nf(x / 1000000, 1) + " milhões"; }
  /* display threshold, in percentage points of revenue: below it the page calls the
     difference noise (the MEI's R$ 1,00). Not a tax number. */
  var NOISE = 0.05;

  /* ---------- copy ---------- */
  var REGIME = { mei: "MEI", simples: "Simples Nacional, tudo no DAS", hibrido: "Simples híbrido", presumido: "Lucro Presumido", real: "Lucro Real" };

  /* [CONTADOR #13] verdict lines. MEI, Simples, Presumido and Real: wording of the
     outline. Híbrido: written in wave 2, not in the outline. */
  var band6 = RATES.simples.anexoI.y2026.value.length - 1;
  var BAND6_DROP = RATES.simples.anexoI.y2026.value[band6].rate - RATES.simples.anexoI.y2027.value[band6].rate;
  var meiDelta = RATES.mei.icms2027.value + RATES.mei.cbs2027.value + RATES.mei.ibs2027.value - RATES.mei.icmsToday.value;
  var VERDICT = {
    mei: { t: "MEI: teu DAS sobe " + brl(meiDelta) + " por mês em " + Y0 + ". O que muda de verdade é a nota fiscal em toda venda." },
    simples: { t: "Simples com tudo no DAS: tua tabela de " + Y0 + " é a mesma de " + YEAR_NOW + ". Diferença no DAS: R$ 0.",
      s: "Vale pra quem fatura até " + millions(SUBLIMIT) + " em 12 meses. Acima disso, a alíquota cai " + nf(BAND6_DROP * 100, 1) + " ponto em " + Y0 + " e " + Y1 + "." },
    hibrido: { t: "Simples híbrido: a fatia de CBS e IBS sai do DAS e passa a ser paga por fora, a " + rate(S) + ", com crédito. A conta depende de quem te vende." },
    presumido: { t: "Lucro Presumido: sai PIS/Cofins de " + rate(RATES.pisCofins.presumido.value) + " sem crédito, entra CBS de " + rate(CBS) + " com crédito. A conta depende de quem te vende." },
    real: { t: "Lucro Real: a alíquota quase empata e o crédito aumenta. Comissão, frete e anúncio passam a contar." }
  };

  var FIELDS = {
    revenue: { t: "money", l: "Faturamento do mês", h: "Total vendido no mês, pelo valor das notas.", ph: "0" },
    rbt12: { t: "money", l: "Faturamento dos últimos 12 meses (RBT12)", h: "Está no extrato do PGDAS-D. Teu contador tem.", ph: "0", est: true },
    anexo: { t: "seg", l: "Atividade", o: [["I", "Comércio (Anexo I)"], ["II", "Indústria ou revenda de importação própria (Anexo II)"]] },
    icmsSale: { t: "pct", l: "ICMS efetivo na venda", h: "Está na tua Planilha de Regras Tributárias, no Emissor de NF-e, ou com o contador.", ph: "0" },
    /* [CONTADOR #11] the CRT field as the way to tell the supplier's regime */
    purchasesRegular: { t: "money", l: "Compras do mês de fornecedor do regime normal", h: "Lucro Presumido ou Real: na nota de compra, CRT = 3. Entra aqui também o fornecedor do Simples que destaca IBS e CBS na nota (ele paga por fora do DAS): o que vale é o valor destacado, não o CRT.", ph: "0" },
    purchasesSimples: { t: "money", l: "Compras do mês de fornecedor do Simples", h: "Na nota de compra, CRT = 1 ou 2. O 2 é Simples acima do sublimite: a CBS dele continua dentro do DAS, então entra aqui.", ph: "0" },
    icmsPurchase: { t: "pct", l: "ICMS médio nas notas de compra", h: "Só das compras de fornecedor do regime normal.", ph: "0" },
    mlInvoices: { t: "money", l: "Faturas do Mercado Livre no mês", h: "Soma de tarifa de venda, frete, Ads e Full.", ph: "0" },
    mlFreight: { t: "money", l: "Dessas faturas, quanto é frete das vendas", h: "Nesta conta, das faturas do Mercado Livre só o frete entra como crédito de PIS/Cofins hoje.", ph: "0" },
    commission: { t: "pct", l: "Tarifa de venda média", h: "A comissão do Mercado Livre sobre o preço. Entra na linha do preço.", ph: "0" },
    simplesCreditRate: { t: "pct", l: "Crédito que vem na nota do fornecedor do Simples", h: "O percentual certo está em cada nota. Sem ele, a conta usa " + rate(RATES.credits.simplesSupplier.value) + ".", ph: nf(RATES.credits.simplesSupplier.value * 100, 1) },
    icmsPurchaseAdj: { k: "icmsPurchase", t: "pct", l: "ICMS médio nas notas de compra", h: "Sem ele, a conta usa o mesmo ICMS da venda.", ph: "" },
    imp_customsValue: { t: "money", l: "Valor aduaneiro do mês", h: "Está na DI ou DUIMP.", ph: "0" },
    imp_dutyRate: { t: "pct", l: "Alíquota do Imposto de Importação", ph: "0" },
    imp_ipiToday: { t: "money", l: "IPI que você paga hoje por mês", h: "Está no DARF. Se não paga, deixa em branco.", ph: "0" },
    imp_ncm: { t: "sel", l: "Teu NCM está na lista de produtos que mantêm IPI?", h: "A lista é a da Zona Franca de Manaus e ainda é preliminar.",
      o: [["nao_sei", "Não sei"], ["sim", "Sim, mantém IPI"], ["nao", "Não, o IPI zera"]] },
    sc_purchasesTotal: { t: "money", l: "Compras do mês", ph: "0" },
    sc_supplierRaise: { t: "pct", l: "Reajuste", ph: "0" },
    sc_marketplaceInvoices: { t: "money", l: "Faturas do Mercado Livre no mês", ph: "0" },
    sc_marketplaceRaise: { t: "pct", l: "Aumento", ph: "0" }
  };
  var STEP2 = {
    mei: ["revenue"],
    simples: ["rbt12", "revenue", "anexo"],
    hibrido: ["rbt12", "revenue", "anexo", "purchasesRegular", "icmsPurchase", "purchasesSimples", "mlInvoices", "commission"],
    presumido: ["revenue", "icmsSale", "purchasesRegular", "purchasesSimples", "mlInvoices", "commission"],
    real: ["revenue", "icmsSale", "purchasesRegular", "purchasesSimples", "mlInvoices", "mlFreight", "commission"]
  };
  var IMPORT_FIELDS = ["imp_customsValue", "imp_dutyRate", "imp_ipiToday", "imp_ncm"];
  var TAKES_CREDIT = { hibrido: true, presumido: true, real: true };
  var GENERAL = { presumido: true, real: true };

  var ERR = {
    revenue_required: ["revenue", "Coloca o faturamento do mês."],
    rbt12_required: ["rbt12", "Coloca o faturamento dos últimos 12 meses."],
    over_simples_limit: ["rbt12", "Acima de " + millions(LIMIT) + " em 12 meses a empresa sai do Simples. Volta e escolhe Lucro Presumido ou Real."],
    icms_sale_required: ["icmsSale", "Coloca o ICMS da venda em %. Se for zero, digita 0."],
    icms_purchase_required: ["icmsPurchase", "Coloca o ICMS médio das notas de compra em %."],
    icms_purchase_invalid: ["icmsPurchase", "ICMS das compras: percentual entre 0 e 99."],
    commission_invalid: ["commission", "Tarifa de venda: percentual entre 0 e 99."]
  };
  var EMPTY = "Preenche este campo. Se for zero, digita 0.";

  /* ---------- state (memory only: nothing is stored in the browser) ---------- */
  var st = { regime: null, v: { anexo: "I", imp_ncm: "nao_sei" }, sw: { icmsBaseOutside: false, mlNoCredit: false, cide: false }, shown: false, last: null, est12: false };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var calcEl = $("#calc"), resultEl = $("#resultado");
  var steps = { 1: $('[data-step="1"]'), 2: $('[data-step="2"]'), 3: $('[data-step="3"]') };

  var form = window.ReformaForm.create({ slug: SLUG, name: MATERIAL, onUnlock: function () { showResult(true); } });
  if (form.viaLink) $("#ribbon").hidden = false;

  /* ---------- static bits that come from rates.js and sample.js ---------- */
  $$("[data-date]").forEach(function (el) {
    var k = el.getAttribute("data-date");
    el.textContent = k === "checked" ? CHECKED : k === "senate" ? dShort(D.senateVote.value) : k === "start" ? START : k === "until" ? Y1 : el.textContent;
  });
  (function proof() {
    if (!SAMPLE) return;
    ["simples", "presumido", "presumidoSoSimples"].forEach(function (key) {
      var r = CALC.compute(SAMPLE.versions[key]);
      var cell = $('[data-proof="' + key + '"]'); if (!cell || !r.ok) return;
      var d = r.diff.perMonth;
      cell.textContent = brl(d);
      var row = cell.closest(".proof-r"); row.classList.toggle("up", d > 0); row.classList.toggle("down", d < 0);
      var w = $('[data-proof-word="' + key + '"]'); if (w) w.textContent = d > 0 ? "a mais por mês" : d < 0 ? "a menos por mês" : "de diferença";
      if (key === "presumido") {
        var sh = $("[data-proof-share]"); if (sh) sh.textContent = pct(r.purchases.currentShare, 0);
        var nc = $("[data-proof-nocredit]"); if (nc) nc.textContent = brl(r.base.perMonth + r.switches.mlNoCredit.effect);
      }
    });
  })();

  /* ---------- fields ---------- */
  function fieldHtml(id) {
    var f = FIELDS[id], k = f.k || id, v = st.v[k], body;
    if (f.t === "seg") {
      body = '<span class="seg">' + f.o.map(function (o) {
        return "<label" + (st.v[k] === o[0] ? ' class="on"' : "") + '><input type="radio" name="f-' + k + '" data-k="' + k + '" value="' + o[0] + '"' + (st.v[k] === o[0] ? " checked" : "") + ">" + esc(o[1]) + "</label>";
      }).join("") + "</span>";
      return '<div class="fld" data-f="' + k + '"><span class="fld-l">' + f.l + "</span>" + body + "</div>";
    }
    if (f.t === "sel") {
      body = '<span class="fld-box"><select data-k="' + k + '" data-t="sel">' + f.o.map(function (o) {
        return '<option value="' + o[0] + '"' + (st.v[k] === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>";
      }).join("") + "</select></span>";
    } else if (f.t === "money") {
      body = '<span class="fld-box"><i>R$</i><input type="text" inputmode="numeric" autocomplete="off" data-k="' + k + '" data-t="money" placeholder="' + (f.ph || "") + '" value="' + (isNum(v) ? nf0.format(v) : "") + '"></span>';
    } else {
      body = '<span class="fld-box"><input type="text" inputmode="decimal" autocomplete="off" data-k="' + k + '" data-t="pct" placeholder="' + (f.ph || "") + '" value="' + (isNum(v) ? String(Math.round(v * 1000000) / 10000).replace(".", ",") : "") + '"><i>%</i></span>';
    }
    return '<label class="fld" data-f="' + k + '"><span class="fld-l">' + f.l + "</span>" + body
      + (f.h ? '<span class="fld-h">' + f.h + "</span>" : "")
      + (f.est ? '<button type="button" class="mini" data-act="est12">Não tenho agora: usar 12 × o faturamento do mês</button>' : "")
      + '<span class="fld-e" aria-live="polite"></span></label>';
  }
  function isNum(x) { return typeof x === "number" && isFinite(x); }
  function parseMoney(s) { var d = String(s).replace(/\D/g, ""); return d === "" ? null : parseInt(d.slice(0, 12), 10); }
  function parsePct(s) {
    var t = String(s).trim().replace(/%/g, "").replace(/\s/g, "").replace(",", ".");
    if (t === "") return null;
    var x = parseFloat(t);
    return isFinite(x) ? x / 100 : NaN;
  }
  function setErr(k, msg) {
    $$('[data-f="' + k + '"]').forEach(function (box) {
      box.classList.toggle("bad", !!msg);
      var e = $(".fld-e", box); if (e) e.textContent = msg || "";
    });
  }

  document.addEventListener("input", function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute("data-k"); if (!k) return;
    var t = el.getAttribute("data-t");
    if (t === "money") {
      /* a comma means the seller is typing cents: read the reais only and
         leave the text alone until the field loses focus */
      var cents = el.value.indexOf(",") >= 0;
      var n = parseMoney(el.value.split(",")[0]);
      if (!cents) el.value = n === null ? "" : nf0.format(n);
      st.v[k] = n;
      if (k === "rbt12") st.est12 = false; /* typed by hand: no longer the 12 × month estimate */
    } else if (t === "pct") {
      st.v[k] = parsePct(el.value);
    } else return;
    setErr(k, "");
    liveUpdate();
  });
  document.addEventListener("focusout", function (e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute("data-t") === "money") {
      var n = st.v[el.getAttribute("data-k")];
      el.value = isNum(n) ? nf0.format(n) : "";
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.closest && e.target.closest('[data-step="2"] input')) { e.preventDefault(); calculate(); }
  });
  /* browsers without :has() still need to show which option is on */
  function markChecked(input) {
    $$('input[name="' + input.name + '"]').forEach(function (i) { var l = i.closest("label"); if (l) l.classList.toggle("on", i.checked); });
  }
  document.addEventListener("change", function (e) {
    var el = e.target; if (!el.getAttribute) return;
    if (el.type === "radio") markChecked(el);
    var k = el.getAttribute("data-k"), swKey = el.getAttribute("data-sw");
    if (el.name === "regime") { pickRegime(el.value); return; }
    if (swKey) { st.sw[swKey] = el.checked; liveUpdate(true); return; }
    if (k && (el.type === "radio" || el.tagName === "SELECT")) { st.v[k] = el.value; liveUpdate(true); }
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-act]"); if (!a) return;
    var act = a.getAttribute("data-act");
    if (act === "back") {
      e.preventDefault();
      /* clear the choice: tapping the same regime again must fire «change» */
      $$('input[name="regime"]').forEach(function (i) { i.checked = false; var l = i.closest("label"); if (l) l.classList.remove("on"); });
      go(1);
    }
    if (act === "edit") { e.preventDefault(); go(2); calcEl.scrollIntoView({ block: "start" }); }
    if (act === "calc") { e.preventDefault(); calculate(); }
    if (act === "top") {
      e.preventDefault();
      if (st.shown && st.regime) go(2); /* back to the numbers, not to the form that is already sent */
      calcEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (act === "est12") {
      e.preventDefault();
      if (st.v.revenue > 0) {
        st.v.rbt12 = st.v.revenue * 12; /* 12 months of the month typed above: an approximation the seller asked for */
        st.est12 = true;
        var i = $('[data-k="rbt12"]'); if (i) i.value = nf0.format(st.v.rbt12);
        setErr("rbt12", ""); liveUpdate();
      } else { setErr("revenue", "Coloca primeiro o faturamento do mês."); var r = $('[data-k="revenue"]'); if (r) r.focus(); }
    }
  });

  /* ---------- steps ---------- */
  function go(n) {
    [1, 2, 3].forEach(function (j) { steps[j].hidden = j !== n; });
    $$("[data-dot]").forEach(function (d) { d.classList.toggle("on", +d.getAttribute("data-dot") <= n); });
  }

  function pickRegime(regime) {
    st.regime = regime;
    if (st.shown) { st.shown = false; resultEl.hidden = true; resultEl.innerHTML = ""; $("#exemplo").hidden = false; }
    var ids = STEP2[regime], v = VERDICT[regime];
    var html = '<button type="button" class="back" data-act="back">← trocar regime</button>'
      + '<p class="verdict">' + v.t + (v.s ? "<small>" + v.s + "</small>" : "") + "</p>"
      + "<h2>2. Teus números do mês</h2>"
      + '<p class="lead">' + (ids.length <= 3 ? "Com isso a conta já sai." : "Com esses números a conta já mostra o sinal: paga mais ou paga menos.") + "</p>";
    if (regime === "simples" || regime === "hibrido") {
      /* month first: the «12 × o mês» shortcut needs it */
      ids = ["revenue", "rbt12"].concat(ids.filter(function (x) { return x !== "revenue" && x !== "rbt12"; }));
    }
    html += ids.map(fieldHtml).join("");
    if (TAKES_CREDIT[regime]) {
      html += '<details class="more"' + (st.v.imp_customsValue > 0 ? " open" : "") + '><summary><span>Importo direto<small>Na alfândega a conta também muda.</small></span></summary><div class="in">'
        + IMPORT_FIELDS.map(fieldHtml).join("") + "</div></details>"
        + '<details class="more"><summary><span>Ajustar premissas<small>Crédito do fornecedor do Simples' + (GENERAL[regime] ? " e ICMS das compras" : "") + ".</small></span></summary><div class=\"in\">"
        + (GENERAL[regime] ? fieldHtml("icmsPurchaseAdj") : "") + fieldHtml("simplesCreditRate") + "</div></details>";
    }
    html += '<button type="button" class="btn" data-act="calc">' + (st.shown ? "Atualizar resultado" : "Calcular minha conta") + "</button>";
    if (regime === "mei" || regime === "simples") {
      html += '<p class="note">No resultado você ainda pode testar reajuste de fornecedor, aumento de tarifa e importação.</p>';
    }
    steps[2].innerHTML = html;
    go(2);
    calcEl.scrollIntoView({ block: "start" });
  }

  /* ---------- from the fields to calc.js ---------- */
  function buildInput() {
    var v = st.v, r = st.regime;
    function val(k) { return isNum(v[k]) ? v[k] : undefined; }
    var inp = {
      regime: r, revenue: val("revenue"), rbt12: val("rbt12"), anexo: v.anexo,
      icmsSale: val("icmsSale"), icmsPurchase: val("icmsPurchase"),
      purchasesRegular: val("purchasesRegular"), purchasesSimples: val("purchasesSimples"),
      simplesCreditRate: val("simplesCreditRate"),
      mlInvoices: val("mlInvoices"), mlFreight: val("mlFreight"), commission: val("commission"),
      switches: st.sw
    };
    if (v.imp_customsValue > 0) {
      inp.import = { customsValue: v.imp_customsValue, dutyRate: val("imp_dutyRate"), otherCharges: 0, ipiToday: val("imp_ipiToday"), ncmOnZfmList: v.imp_ncm };
    }
    if (r === "mei" || r === "simples") {
      inp.scenarios = {
        purchasesTotal: val("sc_purchasesTotal"), supplierRaise: val("sc_supplierRaise"),
        marketplaceInvoices: val("sc_marketplaceInvoices"), marketplaceRaise: val("sc_marketplaceRaise")
      };
    }
    return inp;
  }

  /* the step-2 fields of a regime must be typed, even when the answer is zero:
     an empty «compras» would silently read as «no credits» */
  function checkFields() {
    var ok = true;
    STEP2[st.regime].forEach(function (id) {
      if (FIELDS[id].t === "seg") return;
      var x = st.v[id];
      if (x === null || x === undefined) { setErr(id, EMPTY); ok = false; }
      else if (!isNum(x) || x < 0) { setErr(id, "Número inválido."); ok = false; }
    });
    $$("[data-k][data-t='pct']").forEach(function (el) {
      var k = el.getAttribute("data-k"), x = st.v[k];
      if (x !== null && x !== undefined && (!isNum(x) || x < 0 || x >= 1)) { setErr(k, "Percentual entre 0 e 99."); ok = false; }
    });
    if (st.regime === "real" && isNum(st.v.mlFreight) && isNum(st.v.mlInvoices) && st.v.mlFreight > st.v.mlInvoices) {
      setErr("mlFreight", "O frete não pode passar do total das faturas."); ok = false;
    }
    return ok;
  }
  function showCalcErrors(res) {
    res.errors.forEach(function (code) { var m = ERR[code]; if (m) setErr(m[0], m[1]); });
  }
  function focusFirstError() {
    var bad = $(".fld.bad"); if (!bad) return;
    var d = bad.closest("details"); if (d) d.open = true;
    bad.scrollIntoView({ behavior: "smooth", block: "center" });
    var i = $("input, select", bad); if (i) i.focus({ preventScroll: true });
  }

  function calculate() {
    var fieldsOk = checkFields();
    var res = CALC.compute(buildInput());
    if (!res.ok) showCalcErrors(res);
    if (!fieldsOk || !res.ok) { focusFirstError(); return; }
    st.last = res;
    if (form.unlocked) { showResult(false); return; }
    showGate();
  }

  var timer = null;
  function liveUpdate(now) {
    if (!st.shown) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      var res = CALC.compute(buildInput());
      if (!res.ok) { showCalcErrors(res); return; }
      st.last = res; paint(res);
    }, now ? 0 : 250);
  }

  /* ---------- step 3: the form ---------- */
  function showGate() {
    steps[3].innerHTML = '<button type="button" class="back" data-act="edit">← corrigir meus números</button>'
      + "<h2>3. Tua conta está pronta</h2>"
      + '<ul class="locked" aria-label="Prévia do resultado">'
      + "<li><span>Hoje (" + YEAR_NOW + ")</span><b>R$ •••••</b></li>"
      + "<li><span>A partir de " + START_SHORT + "</span><b>R$ •••••</b></li>"
      + "<li><span>Diferença por mês</span><b>R$ •••••</b></li>"
      + "<li><span>Preço que mantém a margem</span><b>•• %</b></li>"
      + "<li><span>E mais: o calendário do teu regime e o que ainda não dá pra calcular.</span></li></ul>"
      + '<div id="lead-form"></div>';
    form.mount($("#lead-form"), {
      title: "Pra onde mando teu resultado?",
      sub: "O resultado abre aqui na hora. Em seguida o WhatsApp abre pra você receber o link da calculadora liberada.",
      cta: "Ver meu resultado",
      fine: "Calculadora gratuita para sellers do Mercado Livre.",
      revenue: st.v.revenue,
      doneTitle: "Resultado liberado.",
      doneText: "Ele está logo abaixo. Se o WhatsApp não abriu sozinho, toca no botão pra receber o link da calculadora.",
      doneCta: "Receber no WhatsApp"
    });
    go(3);
    calcEl.scrollIntoView({ block: "start" });
  }

  /* ---------- result ---------- */
  function showResult(fresh) {
    var res = st.last || CALC.compute(buildInput());
    if (!res.ok) return;
    st.shown = true;
    resultEl.hidden = false;
    $("#exemplo").hidden = true; /* the visitor now has the real thing */
    resultEl.innerHTML = skeleton(res);
    paint(res);
    if (!fresh) go(2);
    var b = $('[data-act="calc"]', steps[2]); if (b) b.textContent = "Atualizar resultado";
    resultEl.scrollIntoView({ block: "start" });
  }

  function upDown(x) { return Math.round(x * 100) === 0 ? "" : x > 0 ? "up" : "down"; }
  function moreLess(x) { return x > 0 ? "a mais" : "a menos"; }

  /* the parts that hold inputs or switches are built once; paint() fills the rest */
  function skeleton(res) {
    var r = res.regime;
    return '<div class="sheet">'
      + '<div class="sheet-top"><h2>Tua conta de ' + Y0 + "</h2><span>" + REGIME[r] + " · alíquotas conferidas em " + CHECKED + "</span></div>"
      + '<div class="blk" data-out="main"></div>'
      + '<div class="blk" data-out="lines"></div>'
      + (GENERAL[r] ? '<div class="blk" data-out="rule"></div>' : "")
      + (r === "mei" || r === "simples" ? scenBlock(r) : "")
      + priceBlock(r)
      + calendarBlock(r)
      + openBlock(r)
      + askBlock(r)
      + '<div class="blk"><div class="acts">'
      + '<a class="btn" href="' + form.whatsapp + '">Receber o link no WhatsApp</a>'
      + '<a class="btn alt" href="#calc" data-act="top">Refazer com outros números</a></div></div>'
      + '<div class="blk"><p class="disc">' + disclaimer() + "</p></div>"
      + "</div>";
  }

  function paint(res) {
    put("main", mainHtml(res));
    put("lines", linesHtml(res));
    put("rule", ruleHtml(res));
    put("price", priceHtml(res));
    put("scen-out", scenOut(res));
    /* switches: what each would change */
    ["icmsBaseOutside", "mlNoCredit", "cide"].forEach(function (k) {
      var el = $('[data-eff="' + k + '"]', resultEl); if (!el) return;
      var s = res.switches[k];
      if (!s || s.effect === null) { el.textContent = k === "cide" ? "Pra ver o valor, informa a tarifa de venda." : ""; return; }
      el.textContent = Math.round(s.effect) === 0 ? "Não muda tua conta."
        : (s.on ? "Ligado: " : "Se ligar: ") + brl(s.effect) + " " + moreLess(s.effect) + " por mês na tua conta.";
    });
  }
  function put(key, html) { var el = $('[data-out="' + key + '"]', resultEl); if (el && html !== null) el.innerHTML = html; }

  function todayLabel(r) {
    return r === "mei" ? "Imposto dentro do DAS-MEI" : r === "simples" || r === "hibrido" ? "DAS do mês"
      : r === "presumido" ? "PIS/Cofins do mês, sem crédito" : "PIS/Cofins do mês, já com crédito";
  }
  function y27Label(r) {
    return r === "mei" ? "Imposto dentro do DAS-MEI" : r === "simples" ? "DAS do mês"
      : r === "hibrido" ? "DAS menor + CBS e IBS por fora, já com crédito" : "CBS + IBS do mês, já com crédito";
  }

  function mainHtml(res) {
    var r = res.regime, d = res.diff.perMonth, tot = res.total.perMonth;
    var head, sub;
    var rows = [];
    var saleDelta = res.y2027 - res.today;
    rows.push([r === "simples" || r === "mei" ? "DAS" : r === "hibrido" ? "DAS + CBS e IBS por fora" : "Imposto sobre a venda: PIS/Cofins vira CBS + IBS", saleDelta]);
    if (Math.round(res.icmsEffect) !== 0) rows.push(["ICMS, com IBS e CBS fora da base (hipótese ligada)", res.icmsEffect]);
    if (res.import) rows.push(["Importação", res.import.diff]);
    if (res.scenarios && Math.round(res.scenarios.total) !== 0) rows.push(["Linhas que você preencheu abaixo", res.scenarios.total]);
    if (res.switches.cide.on && res.switches.cide.effect !== null) rows.push(["CIDE-Digital repassada inteira (hipótese ligada; vale a partir de " + dMonth(D.cideStart.value + "-01") + ")", res.switches.cide.effect]);

    if (r === "simples" && rows.length === 1) {
      head = Math.round(d) === 0 ? "No DAS: R$ 0 de diferença em " + Y0 + "." : "No DAS: " + brl(d) + " " + moreLess(d) + " por mês em " + Y0 + ".";
    } else if (r === "mei" && rows.length === 1) {
      head = brl(d) + " a mais por mês no DAS-MEI.";
    } else {
      head = Math.round(tot) === 0 ? "R$ 0 de diferença por mês." : brl(tot) + " " + moreLess(tot) + " por mês.";
    }
    sub = Math.round(tot * 100) === 0 ? (r === "simples" || r === "mei" ? "O imposto dentro do DAS fica igual." : "Teu imposto sobre a venda fica igual.")
      : Math.abs(res.total.points) < NOISE ? "Menos de " + nf(NOISE, 2) + " ponto percentual do teu faturamento."
        : points(res.total.points) + " do teu faturamento. " + (tot > 0 ? "Sai da" : "Fica na") + " tua margem se o preço ficar parado.";

    var tags = [];
    if (res.switches.icmsBaseOutside && res.switches.icmsBaseOutside.on) tags.push("IBS e CBS fora da base do ICMS");
    if (res.switches.mlNoCredit && res.switches.mlNoCredit.on) tags.push("faturas do Mercado Livre sem crédito");
    if (res.switches.cide.on && res.switches.cide.effect !== null) tags.push("CIDE-Digital repassada");

    var small26 = "", small27 = "";
    if (res.simples) {
      small26 = "Alíquota efetiva de " + eff(res.simples.effective2026) + ".";
      small27 = r === "simples" ? "Alíquota efetiva de " + eff(res.simples.effective2027) + "." : "DAS sem a fatia de CBS e IBS, mais " + rate(S) + " por fora.";
    } else if (r === "mei") {
      small26 = "ICMS fixo do comércio."; small27 = "ICMS + CBS + IBS fixos.";
    } else {
      small26 = (r === "presumido" ? rate(RATES.pisCofins.presumido.value) : rate(RATES.pisCofins.real.value)) + " sobre o preço sem ICMS.";
      small27 = "CBS " + rate(CBS) + " + IBS " + rate(IBS) + " por fora, menos os créditos.";
    }

    var html = '<p class="verdict">' + VERDICT[r].t + "</p>"
      + '<div class="duo"><div><span class="cap">Hoje (' + YEAR_NOW + ")</span><b>" + brl(res.today) + "</b><small>" + todayLabel(r) + ". " + small26 + "</small></div>"
      + '<div><span class="cap">A partir de ' + START_SHORT + "</span><b>" + (res.y2027 < 0 ? "− " : "") + brl(res.y2027) + "</b><small>" + y27Label(r) + ". " + small27 + "</small></div></div>"
      + '<div class="delta ' + upDown(tot) + '"><b>' + head + "</b><span>" + sub + "</span></div>";
    if (rows.length > 1) {
      html += '<table class="kv" style="margin-top:12px"><tbody>' + rows.map(function (x) { return "<tr><td>" + x[0] + "</td><td>" + signed(x[1]) + "</td></tr>"; }).join("")
        + '<tr class="sum"><td>Total por mês</td><td>' + signed(tot) + "</td></tr></tbody></table>";
    }
    if (tags.length) {
      html += '<p class="tag">Hipótese ligada: ' + tags.join("; ") + ". Sem ela" + (tags.length > 1 ? "s" : "") + ": " + signed(res.base.total + (res.scenarios ? res.scenarios.total : 0)) + " por mês.</p>";
    }
    /* reviewers, 16/12/2026: this open rule can be worth more than the result itself, so it is said here and not only at the bottom */
    var ib = res.switches.icmsBaseOutside;
    if (ib && !ib.on && Math.round(ib.effect) !== 0) {
      html += '<p class="tag">Regra em aberto: ninguém definiu ainda se IBS e CBS entram na base do ICMS. A conta usa a leitura dos estados (entram). Se ficarem fora, teu resultado passa de ' + signed(tot) + " pra " + signed(tot + ib.effect) + ' por mês. A chave pra simular está em «O que ainda não dá pra calcular».</p>';
    }
    if (res.warnings.indexOf("credit_exceeds_debit") >= 0) {
      html += '<p class="muted" style="margin-top:10px">Teus créditos passam do débito neste mês: sobra saldo credor. Como e quando ele vira dinheiro depende das regras de ressarcimento. Confirma com o contador.</p>';
    }
    return html;
  }

  function row(label, value, cls) { return "<tr" + (cls ? ' class="' + cls + '"' : "") + "><td>" + label + "</td><td>" + value + "</td></tr>"; }
  function headRow(label) { return '<tr class="head"><td colspan="2"><span class="cap">' + label + "</span></td></tr>"; }

  function linesHtml(res) {
    var r = res.regime, R = res.revenue, h = "<h3>A conta, linha por linha</h3>", g = res.general, sp = res.simples;
    if (r === "mei") {
      /* [CONTADOR #2] */
      return h + '<table class="kv"><tbody>'
        + row("Hoje: ICMS fixo dentro do DAS-MEI (comércio)", "R$ " + nf2.format(RATES.mei.icmsToday.value))
        + row(Y0 + " e " + Y1 + ": ICMS R$ " + nf2.format(RATES.mei.icms2027.value) + " + CBS R$ " + nf(RATES.mei.cbs2027.value, 3) + " + IBS R$ " + nf(RATES.mei.ibs2027.value, 3), "R$ " + nf2.format(res.y2027))
        + row("Diferença por mês", signed(res.diff.perMonth), "sum") + "</tbody></table>"
        + '<p class="muted">O INSS dentro do DAS-MEI acompanha o salário mínimo de ' + Y0 + ". Isso não é a reforma e não entra nesta conta.</p>"
        + '<p class="muted">A partir de ' + Y0 + " o MEI precisa emitir nota fiscal em toda venda.</p>";
    }
    if (r === "simples" || r === "hibrido") {
      /* [CONTADOR #1] */
      var t = '<table class="kv"><tbody>'
        + row(sp.band + "ª faixa do Anexo " + sp.anexo + "<small>Alíquota nominal de " + rate(sp.nominal2026) + (sp.nominal2027 !== sp.nominal2026 ? " em " + YEAR_NOW + " e " + rate(sp.nominal2027) + " em " + Y0 : "") + (sp.deduct ? ", menos " + brl(sp.deduct) + " de dedução" : "") + "</small>", "")
        + row("Alíquota efetiva em " + YEAR_NOW, eff(sp.effective2026))
        + row("Alíquota efetiva em " + Y0 + " e " + Y1, eff(sp.effective2027))
        + row("DAS hoje sobre " + brl(R), brl(sp.das2026));
      if (r === "simples") {
        t += row("DAS em " + Y0, brl(sp.das2027)) + row("Diferença no DAS", signed(res.y2027 - res.today), "sum") + "</tbody></table>";
        t += '<p class="muted">Dentro do DAS, PIS e Cofins trocam de nome: viram CBS e IBS, ' + rate(sp.cbsIbsShare) + " do que você paga. Teu cliente com CNPJ no regime normal toma crédito só dessa fatia: " + pct(sp.buyerCreditRate) + " do valor da nota.</p>";
        if (sp.nominal2027 !== sp.nominal2026) t += '<p class="muted">Você está na ' + sp.band + "ª faixa: a alíquota nominal cai de " + rate(sp.nominal2026) + " pra " + rate(sp.nominal2027) + " em " + Y0 + " e " + Y1 + ". Em " + PHASE[0].year + " ela volta pros " + rate(sp.nominal2026) + " de hoje.</p>";
      } else {
        /* [CONTADOR #8] */
        t += headRow("A partir de " + START_SHORT)
          + row("DAS sem a fatia de CBS e IBS (" + rate(sp.cbsIbsShare) + " a menos)", brl(g.dasPart))
          + row("CBS " + rate(CBS) + " + IBS " + rate(IBS) + " por fora<small>Sobre o preço líquido de " + brl(g.net) + "</small>", brl(g.debit))
          + creditRows(res)
          + row("DAS + CBS e IBS a pagar", brl(res.y2027), "sum") + "</tbody></table>"
          + '<p class="muted">Premissas a confirmar com o contador: a base da CBS e do IBS é o teu preço sem os dois tributos, e o DAS continua calculado sobre o faturamento cheio.</p>';
      }
      if (st.est12 && res === st.last) t += '<p class="muted">A faixa foi calculada com 12 × o faturamento do mês. Com o RBT12 do teu PGDAS-D a alíquota pode mudar.</p>';
      if (sp.aboveSublimit) t += '<p class="muted"><b>Atenção:</b> acima de ' + millions(SUBLIMIT) + " em 12 meses o ICMS sai do DAS e é pago à parte, pelas regras normais. Essa parte não está nesta conta.</p>";
      return h + t;
    }
    /* Lucro Presumido and Lucro Real [CONTADOR #4, #6, #7] */
    var td = res.todayDetail;
    var out = '<table class="kv"><tbody>' + headRow("Hoje (" + YEAR_NOW + ")")
      + row("Preço sem ICMS", brl(td.base));
    if (r === "presumido") out += row("PIS/Cofins de " + rate(RATES.pisCofins.presumido.value) + ", sem crédito", brl(td.debit), "sum");
    else out += row("PIS/Cofins de " + rate(RATES.pisCofins.real.value), brl(td.debit))
      + row("Crédito de hoje<small>" + rate(RATES.pisCofins.real.value) + " sobre " + brl(td.creditBase) + ": compras sem ICMS mais frete das vendas. Comissão não entra.</small>", "− " + brl(td.credit))
      + row("PIS/Cofins a pagar", brl(res.today), "sum");
    out += headRow("A partir de " + START_SHORT)
      + row("Preço líquido, sem ICMS e sem CBS/IBS", brl(g.net))
      + row("CBS " + rate(CBS) + " + IBS " + rate(IBS) + " por fora", brl(g.debit))
      + creditRows(res)
      + row("CBS + IBS a pagar", (res.y2027 < 0 ? "− " : "") + brl(res.y2027), "sum");
    if (Math.round(res.icmsEffect) !== 0) {
      out += headRow("ICMS, com a hipótese ligada")
        + row("ICMS na venda", brl(res.icms.saleToday) + " → " + brl(res.icms.sale2027))
        + row("Crédito de ICMS nas compras", brl(res.icms.creditToday) + " → " + brl(res.icms.credit2027))
        + row("Efeito no ICMS", signed(res.icmsEffect), "sum");
    }
    out += "</tbody></table>";
    if (res.import) out += importTable(res);
    out += '<p class="muted"><b>Premissas desta conta:</b> teu preço pro comprador não muda; teus fornecedores e o Mercado Livre mantêm o total das notas; tarifa, frete, Ads e Full do Mercado Livre geram crédito; IBS e CBS entram na base do ICMS, como os estados vêm dizendo. O ICMS em si fica igual em ' + Y0 + " e " + Y1 + ".</p>";
    return h + out;
  }

  function creditRows(res) {
    var c = res.general.credits, out = "";
    out += row("Crédito das compras de fornecedor do regime normal", "− " + brl(c.regular));
    out += row("Crédito das compras de fornecedor do Simples<small>" + rate(c.simplesCreditRate) + " do valor da nota</small>", "− " + brl(c.simples));
    out += row("Crédito das faturas do Mercado Livre" + (res.switches.mlNoCredit && res.switches.mlNoCredit.on ? "<small>Hipótese ligada: sem crédito</small>" : ""), "− " + brl(c.ml));
    return out;
  }

  /* [CONTADOR #9] */
  function importTable(res) {
    var im = res.import;
    var t = '<table class="kv"><tbody>' + headRow("Importação")
      + row("Hoje: PIS/Cofins-Importação de " + rate(RATES.pisCofins.importacao.value) + (im.creditToday ? "<small>Você paga e toma de crédito: custo zero</small>" : "<small>Custo: teu regime não toma esse crédito</small>"), brl(im.costToday))
      + row(Y0 + ": CBS + IBS de " + rate(S) + " sobre " + brl(im.base2027) + (im.credit2027 ? "<small>Você paga " + brl(im.paid2027) + " na alfândega e toma tudo de crédito</small>" : "<small>Custo: no Simples com tudo no DAS e no MEI não há crédito</small>"), brl(im.cost2027));
    if (im.ipiToday > 0) {
      t += row("IPI: hoje " + brl(im.ipiToday) + (im.ncmOnZfmList === "nao" ? "<small>Teu NCM fora da lista: zera em " + Y0 + "</small>"
        : im.ncmOnZfmList === "sim" ? "<small>Teu NCM na lista: continua</small>"
          : "<small>Você não sabe se o NCM está na lista. A conta deixa o IPI como está. Se zerar, são " + brl(im.ipiSavingIfNotOnList) + " a menos por mês.</small>"), brl(im.ipi2027));
    }
    t += row("Diferença na importação", signed(im.diff), "sum") + "</tbody></table>";
    return t;
  }

  /* the purchasing rule [CONTADOR #7; arithmetic is ours] */
  function ruleHtml(res) {
    var p = res.purchases; if (!p) return null;
    var h = "<h3>Quem te vende decide o sinal</h3>";
    if (!(p.total > 0)) {
      h += "<p>Sem compras na conta, não há crédito de fornecedor: sobra só o das faturas do Mercado Livre.</p>";
    } else {
      h += "<p>Hoje " + pct(p.currentShare, 0) + " das tuas compras vêm de fornecedor do regime normal, que gera crédito cheio de CBS e IBS.</p>";
      if (p.breakEvenShare === null) h += "";
      else if (p.breakEvenShare > 0 && p.breakEvenShare < 1) {
        h += "<p><b>Ponto de empate: " + pct(p.breakEvenShare, 0) + ".</b> Com mais do que isso em fornecedor do regime normal, " + Y0 + " sai mais barato que hoje. Com menos, sai mais caro.</p>";
      } else if (p.allSimplesDiff <= 0 && p.allRegularDiff <= 0) {
        h += "<p>Com qualquer mistura de fornecedores, " + Y0 + " sai igual ou mais barato que hoje nesta conta.</p>";
      } else {
        h += "<p>Com qualquer mistura de fornecedores, " + Y0 + " sai mais caro que hoje nesta conta.</p>";
      }
    }
    h += "<p>Na hora de cotar: só pelo crédito de CBS e IBS, um fornecedor do regime normal pode cobrar até <b>" + pct(p.supplierPremium, 1) + " a mais</b> na nota que um do Simples e sair pelo mesmo custo líquido. O crédito de ICMS, que já existe hoje, entra por cima disso.</p>";
    return h;
  }

  /* MEI and Simples: three lines where the margin can still move.
     Each is the seller's own what-if, zero by default. */
  function scenBlock(r) {
    return '<div class="blk scen"><h3>Onde a margem ainda pode mexer</h3>'
      + '<p class="muted">' + (r === "mei" ? "O DAS quase não muda." : "No DAS não muda nada.") + " Fora dele, três linhas podem mexer na tua margem em " + Y0 + ". Preenche as que valem pra você.</p>"
      + '<div class="line"><b>1. Fornecedor reajustou o preço</b><p>Fornecedor do regime normal troca PIS/Cofins por CBS e pode repassar. ' + (r === "mei" ? "O MEI" : "O Simples") + ' não toma crédito: qualquer reajuste é custo cheio.</p><div class="pair">' + fieldHtml("sc_purchasesTotal") + fieldHtml("sc_supplierRaise") + "</div></div>"
      + '<div class="line"><b>2. Tarifa do marketplace sobe</b><p>O Mercado Livre não publicou tarifa nova pra ' + Y0 + '. Preenche se ele avisar reajuste.</p><div class="pair">' + fieldHtml("sc_marketplaceInvoices") + fieldHtml("sc_marketplaceRaise") + "</div></div>"
      + '<div class="line"><b>3. Importo direto</b><p>Na alfândega, PIS/Cofins-Importação de ' + rate(RATES.pisCofins.importacao.value) + " dá lugar a CBS + IBS de " + rate(S) + ", cobrados sobre valor aduaneiro mais Imposto de Importação. O IPI zera pra maioria dos produtos.</p>"
      + '<details class="more"' + (st.v.imp_customsValue > 0 ? " open" : "") + '><summary><span>Preencher a importação do mês</span></summary><div class="in">'
      + IMPORT_FIELDS.map(fieldHtml).join("") + "</div></details></div>"
      + '<div data-out="scen-out"></div></div>';
  }
  function scenOut(res) {
    if (!res.scenarios) return null;
    var extra = res.scenarios.total + (res.import ? res.import.diff : 0);
    var h = "";
    if (res.import) h += importTable(res);
    if (Math.round(extra * 100) === 0) return h + '<p class="out muted">Nenhuma linha preenchida: R$ 0 fora do DAS.</p>';
    return h + '<p class="out">Soma das linhas que você preencheu: <b>' + brl(extra) + " " + moreLess(extra) + " por mês</b>.</p>";
  }

  /* [CONTADOR #12] the price that keeps the margin */
  function priceHtml(res) {
    var p = res.price;
    /* a difference below NOISE points of revenue does not move a price, with or without the fee */
    if (Math.abs(res.total.points) < NOISE) return "<b>Não precisa mexer.</b><p>Pelo imposto sobre a venda, teu preço de hoje segura a mesma margem em " + Y0 + ".</p>";
    if (p.needs === "commission") return "<b>Falta a tarifa de venda.</b><p>Com ela a conta diz quanto o preço precisa subir.</p>";
    if (p.needs === "factor") return "<p>Com esses números, a tarifa e o imposto levam o real inteiro. Confere os campos.</p>";
    if (p.pct > 0) return "<b>+" + pct(p.pct, 1) + " no preço</b><p>É o reajuste que devolve os " + brl(res.total.perMonth) + " por mês. Cada real a mais de preço deixa R$ " + nf2.format(p.factor) + " depois de imposto e tarifa de venda.</p>";
    return "<b>Não precisa subir.</b><p>Dá pra baixar até " + pct(-p.pct, 1) + " e ficar com a margem de hoje. Ou manter o preço e ficar com os " + brl(res.total.perMonth) + " por mês.</p>";
  }
  function priceBlock(r) {
    /* [BRIDGE] the calculator says how much to raise; whether the category bears
       that price and what competitors do is market data it does not have. */
    return '<div class="blk price"><h3>Preço que mantém a margem</h3><div data-out="price"></div>'
      + (r === "mei" || r === "simples" ? '<div class="fee">' + fieldHtml("commission") + "</div>" : "")
      + '<p class="muted">Essa conta diz quanto o preço precisa mudar. Ela não sabe se a tua categoria aguenta esse preço nem o que o concorrente vai fazer.</p>'
      + '<p class="muted">Conta simplificada: sem IRPJ e CSLL, e sem efeito do preço no volume de vendas.</p></div>';
  }

  /* calendar by regime: dates from rates.js */
  /* Mercado Livre's own notice to sellers (Central de Ajuda, artigo 59493, read on 16/12/2026) */
  var NFE_RULE = "O Mercado Livre passa a exigir nota fiscal em toda venda, com o total exato pago pelo comprador: produto, menos descontos, mais acréscimos e o frete que ele pagou. Quem usa o Emissor de NF-e do Mercado Livre não precisa mudar nada.";
  function calendarBlock(r) {
    var phase = PHASE[0].year + " a " + PHASE[PHASE.length - 1].year, end = String(D.icmsEnd.value);
    var win = cap(dMonth(D.hybridNextWindow.value + "-01"));
    var cuts = nf(PHASE[0].cut * 100, 0) + "% em " + PHASE[0].year + " até " + nf(PHASE[PHASE.length - 1].cut * 100, 0) + "% em " + PHASE[PHASE.length - 1].year;
    var items;
    if (r === "mei") items = [
      [cap(START), "DAS com " + brl(meiDelta) + " a mais. Nota fiscal obrigatória em toda venda, com o total exato pago pelo comprador."],
      [Y0 + " e " + Y1, "Valores fixos iguais nos dois anos."],
      [PHASE[0].year + " a " + end, "Os valores fixos mudam aos poucos. A tabela está na Lei Complementar 214, Anexo XXIII."]
    ];
    else if (r === "simples") items = [
      [cap(START), NFE_RULE],
      [Y0 + " e " + Y1, "Mesma tabela, mesma alíquota. PIS e Cofins viram CBS e IBS dentro do DAS."],
      [win, "Abre a janela pra escolher se o IBS e a CBS do 2º semestre ficam dentro ou fora do DAS. Vendendo pra consumidor final, a conta do híbrido costuma sair mais cara: simula antes.", true],
      [phase, "A alíquota total continua a mesma. Dentro do DAS, a fatia do ICMS vai passando pro IBS."],
      [end, "ICMS e ISS deixam de existir."]
    ];
    else items = [
      [cap(START), "Acabam PIS e Cofins. Entram CBS de " + rate(CBS) + " e IBS de " + rate(IBS) + ", por fora e com crédito. Pela lei, o IPI zera, menos pros produtos da lista da Zona Franca de Manaus, que ainda é preliminar."],
      [cap(START), NFE_RULE],
      r === "hibrido" ? [win, "Abre a janela pra voltar com o IBS e a CBS pra dentro do DAS no 2º semestre, ou continuar fora.", true] : null,
      [Y0 + " e " + Y1, "ICMS e ISS seguem iguais."],
      [phase, "ICMS e ISS caem aos poucos (" + cuts + " da alíquota de " + Y1 + ") e o IBS sobe no lugar. As alíquotas do IBS ainda não foram fixadas."],
      [end, "ICMS e ISS deixam de existir."]
    ].filter(Boolean);
    return '<div class="blk"><h3>Quando muda pra você</h3><ul class="cal">' + items.map(function (x) {
      return "<li" + (x[2] ? ' class="next"' : "") + "><b>" + x[0] + "</b><span>" + x[1] + "</span></li>";
    }).join("") + "</ul></div>";
  }

  /* «o que ainda não dá pra calcular»: every switch starts off [CONTADOR #5, #14] */
  function sw(key, title, small) {
    return '<label class="sw"><input type="checkbox" data-sw="' + key + '"' + (st.sw[key] ? " checked" : "") + '><span class="sw-ui"></span><span class="sw-t">' + title
      + "<small>" + (small || "") + '<span data-eff="' + key + '"></span></small></span></label>';
  }
  function openBlock(r) {
    var items = [];
    if (GENERAL[r]) items.push("<b>IBS e CBS entram na base do ICMS?</b><p>O Paraná diz que sim em boletim oficial, e outros estados vão na mesma linha. A lei não diz, e a discussão já chegou à Justiça. A conta acima usa a leitura dos estados.</p>"
      + sw("icmsBaseOutside", "Simular IBS e CBS fora da base do ICMS", "Muda a tua venda e o crédito de ICMS das tuas compras. "));
    if (TAKES_CREDIT[r]) items.push("<b>O Mercado Livre vai destacar IBS e CBS nas faturas?</b><p>Pela lei, tarifa, frete, Ads e Full dão crédito (LC 214, art. 47), desde que o imposto venha destacado na nota e seja pago. A dúvida é prática: o Mercado Livre ainda não mostrou como vai faturar em " + Y0 + " nem publicou tarifa nova. Ele só avisou que o Mercado Ads passa a ter nota fiscal própria. A conta assume crédito cheio e valores iguais aos de hoje.</p>"
      + sw("mlNoCredit", "Simular faturas do Mercado Livre sem nenhum crédito", ""));
    else items.push("<b>As tarifas do Mercado Livre em " + Y0 + "</b><p>Ele não publicou nenhuma mudança. Se publicar, usa a linha «Tarifa do marketplace sobe» ali em cima.</p>");
    /* CIDE-Digital: law since 15/12/2026 (Lei 15.588/2026, read on planalto.gov.br on 16/12/2026).
       Still only here and off by default: the platform owes it, what reaches the seller is unknown. */
    items.push('<b><span class="law">Lei desde ' + dShort(D.cideLaw.value) + '</span>CIDE-Digital</b><p>Lei 15.588/2026. Vale a partir de ' + dMonth(D.cideStart.value + "-01") + ": " + rate(RATES.cideDigital.rate.value) + " sobre o que as grandes plataformas recebem pela intermediação, cobrados da plataforma, não do seller. Quanto disso chega na tua tarifa, ninguém sabe: o Mercado Livre não publicou tarifa nova.</p>"
      + sw("cide", "Simular a CIDE-Digital repassada inteira pra você", "Pior caso: " + rate(RATES.cideDigital.rate.value) + " em cima da tua tarifa de venda. "));
    items.push("<b>Split payment</b><p>Não há data oficial pra venda a consumidor final em marketplace. Quando vier, o imposto passa a sair na liquidação da venda. O valor é o mesmo; o que encurta é o teu capital de giro.</p>");
    items.push("<b>Lista de produtos que mantêm IPI</b><p>Preliminar. A Receita Federal fez consulta pública até " + dShort(D.ipiConsultationEnd.value) + ". Se você importa e não sabe se o teu NCM está na lista, a conta deixa o IPI como está.</p>");
    items.push("<b>Depois de " + Y1 + "</b><p>As alíquotas do IBS de estados e municípios não foram fixadas. Por isso esta calculadora não mostra número de " + PHASE[0].year + " a " + D.icmsEnd.value + ", só o calendário.</p>");
    return '<div class="blk open"><h3>O que ainda não dá pra calcular</h3><p class="muted">Situação em ' + CHECKED + ". Onde dá pra simular, tem uma chave. Todas começam desligadas.</p>"
      + items.map(function (x) { return '<div class="item">' + x + "</div>"; }).join("") + "</div>";
  }

  function askBlock(r) {
    var q = r === "mei" ? [
      "A partir de " + Y0 + " eu preciso emitir nota em toda venda. Meu emissor está pronto pra isso?",
      "Com meu faturamento de hoje, eu continuo cabendo no MEI em " + Y0 + "?",
      "Algum fornecedor meu já avisou reajuste por causa da CBS?"
    ] : r === "simples" ? [
      "Minha faixa e minha alíquota efetiva no PGDAS-D batem com esta conta?",
      "Quanto eu vendo pra empresa com CNPJ? Vale simular o híbrido na janela de " + dMonth(D.hybridNextWindow.value + "-01") + "?",
      "Quais dos meus fornecedores são do regime normal e já avisaram reajuste?"
    ] : r === "hibrido" ? [
      "Qual é a base da CBS e do IBS na minha venda, e quanto o meu DAS cai de verdade?",
      "Meus clientes com CNPJ aproveitam o crédito cheio? Ele compensa o que eu pago a mais?",
      "Na janela de " + dMonth(D.hybridNextWindow.value + "-01") + ", vale voltar com tudo pra dentro do DAS?"
    ] : [
      "Quanto das minhas compras vem de fornecedor do Simples e que percentual de crédito vem na nota de cada um?",
      "As faturas do Mercado Livre (tarifa, frete, Ads, Full) vão me dar crédito de CBS e IBS?",
      "Meu estado coloca IBS e CBS na base do ICMS em " + Y0 + "?"
    ];
    return '<div class="blk"><h3>3 perguntas pra levar pro teu contador</h3><ol class="ask">' + q.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol></div>";
  }

  /* [CONTADOR #13] disclaimer: the outline's text. [data] = the date in rates.js.
     The last sentence prints only when the accountant's name, CRC and date are
     in rates.js. The PENDENTE mark that stood in its place was removed on
     16/12/2026 on Karolina's word: the formulas had been reviewed. */
  function disclaimer() {
    var a = RATES.meta.accountant;
    var review = a && a.name && a.crc && a.date
      ? "Fórmulas revisadas por " + esc(a.name) + ", " + esc(a.crc) + ", em " + dShort(a.date) + "."
      : "";
    return "Esta calculadora é uma estimativa educativa. Ela usa a Lei Complementar 214/2025 e a alíquota de referência da CBS de " + rate(RATES.cbs.reference.value)
      + " aprovada pelo Senado em " + dShort(D.senateVote.value) + ". Não é parecer contábil nem jurídico. Em " + CHECKED
      + " ainda estavam em aberto: a base do ICMS com IBS e CBS, a lista de produtos que mantêm IPI, o início do split payment e as tarifas dos marketplaces em " + Y0
      + ". Antes de mudar preço, regime ou fornecedor, confirma a conta com o teu contador. " + review;
  }
  $("#disclaimer").innerHTML = disclaimer();

  /* ---------- «É isto que sai no final»: the sample store, real output ---------- */
  (function example() {
    var host = $("#exemplo-in"); if (!host || !SAMPLE) return;
    var res = CALC.compute(SAMPLE.versions.presumido); if (!res.ok) return;
    var d = res.diff.perMonth, p = res.purchases, noCredit = res.base.perMonth + res.switches.mlNoCredit.effect;
    host.insertAdjacentHTML("beforeend",
      '<p class="cap" style="margin-top:16px">Exemplo: a loja de ' + brl(res.revenue) + " por mês, no Lucro Presumido</p>"
      + '<div class="duo"><div><span class="cap">Hoje (' + YEAR_NOW + ")</span><b>" + brl(res.today) + "</b><small>PIS/Cofins do mês, sem crédito.</small></div>"
      + '<div><span class="cap">A partir de ' + START_SHORT + "</span><b>" + brl(res.y2027) + "</b><small>CBS + IBS do mês, já com crédito.</small></div></div>"
      + '<div class="delta ' + upDown(d) + '"><b>' + brl(d) + " " + moreLess(d) + " por mês.</b><span>" + points(res.diff.points) + " do faturamento.</span></div>"
      + '<table class="kv" style="margin-top:12px"><tbody>'
      + row("Ponto de empate: fatia das compras que precisa vir de fornecedor com crédito cheio", pct(p.breakEvenShare, 0))
      + row("Quanto a mais esse fornecedor pode cobrar na nota e empatar com um do Simples", pct(p.supplierPremium, 1))
      + row("A mesma conta se as faturas do Mercado Livre não gerarem crédito", signed(noCredit))
      + "</tbody></table>"
      + '<p style="color:var(--ink-2)">Saída desta calculadora pra loja de exemplo. A última linha é uma das chaves do bloco «o que ainda não dá pra calcular»: o resultado mostra o que é lei e o que ainda é hipótese.</p>');
  })();
})();
