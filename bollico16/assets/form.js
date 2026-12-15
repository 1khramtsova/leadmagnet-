/* Ficha de inscrição — live Gabriel Bollico (ao vivo 9/12/2026, autolive todo dia às 19h desde 15.12).
   Uma lógica pras versões do lendingue (/bollico16, /bollico16-ia, /bollico16-doc,
   /bollico16b). Cada página define antes deste script:

     window.LIVE_FORM = { variant: "brilho" | "ia" | "doc" | "b", button: "texto do botão" };

   Datas na página: qualquer elemento com data-when="word|Word|WORD|date|short|mid|long"
   recebe a data da próxima live (hoje ou amanhã, 19h de Brasília); links com
   data-cal viram "Adicionar à agenda" pra essa data. No HTML fica um texto neutro
   ("hoje") pra quem estiver sem JS.

   A forma é a mesma da resenha3, só muda o page (auto-bollico16-ia): POST /api/lead
   com live = "auto-bollico16-ia"; o servidor repassa pro Make exatamente o que a
   forma Tilda manda (page, formid, tranid, COOKIES, utm_*). As versões A/B/C
   se separam no CRM pelo utm_content = nome do conjunto (_lpA / _lpB / _lpC). */
(function () {
  "use strict";
  var CFG = window.LIVE_FORM || {};
  /* Código do lead no Make (page): auto-bollico16-ia nas três versões desde 10.12
     (Karolina); antes era live091226. A página pode trocar com LIVE_FORM.live. */
  var LIVE = CFG.live || "auto-bollico16-ia";
  var FORM_ID = "form6262311103"; /* mesma forma Tilda da resenha3 (projeto 10871411) */
  /* Depois do envio: a página de confirmação do autolive, com o robô do WhatsApp
     (lembrete, link da live), como o bollico-15 na Tilda (Karolina, 15.12).
     Até 15.12 ia direto pro grupo da live de 9/12 (chat.whatsapp.com/EkZGuESM6FeLCXqBMykdTy).
     Vazio = mostra a confirmação aqui mesmo. */
  var SUCCESS_URL = CFG.successUrl != null ? CFG.successUrl : "https://br.joompulse.com/inscricao-confirmada";
  var BTN = CFG.button || "Garantir minha vaga grátis";

  var q = new URLSearchParams(location.search);
  var UTM = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) { var v = q.get(k); if (v) UTM[k] = v; });

  function $(id) { return document.getElementById(id); }
  var form = $("ficha-form");
  if (!form) return;
  var host = $("ficha-host");
  var sending = false;

  function sid() { return "b16" + (CFG.variant || "") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); }
  function digits(v) { var d = String(v || "").replace(/\D/g, ""); if (d.length >= 12 && d.indexOf("55") === 0) d = d.slice(2); return d; }
  function fmt(d) {
    if (d.length === 11) return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
    if (d.length === 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return d;
  }
  function mark(id, bad) { var el = $(id); if (el) el.classList.toggle("bad", !!bad); }

  /* País do telefone (Karolina, 04.12): Brasil por padrão, dá pra trocar no
     seletor ao lado do número. Brasil fica com a máscara da Tilda
     (99) 99999-9999 e 10–11 dígitos; outro país aceita o número sem máscara.
     O Phone vai sempre com o código, como a Tilda manda: "+55 (11) 99999-9999",
     "+351 912345678". Colar "+351 9…" ou "00351…" troca o país sozinho. */
  var CODES = { BR: "55", PT: "351", US: "1", AR: "54", PY: "595", UY: "598", CL: "56", CO: "57", MX: "52", PE: "51", BO: "591", ES: "34",
    AF: "93", AL: "355", DZ: "213", AD: "376", AO: "244", AG: "1", AM: "374", AU: "61", AT: "43", AZ: "994", BS: "1", BH: "973", BD: "880", BB: "1",
    BY: "375", BE: "32", BZ: "501", BJ: "229", BT: "975", BA: "387", BW: "267", BN: "673", BG: "359", BF: "226", BI: "257", KH: "855", CM: "237",
    CA: "1", CV: "238", CF: "236", TD: "235", CN: "86", KM: "269", CG: "242", CD: "243", CR: "506", CI: "225", HR: "385", CU: "53", CW: "599",
    CY: "357", CZ: "420", DK: "45", DJ: "253", DM: "1", DO: "1", EC: "593", EG: "20", SV: "503", GQ: "240", ER: "291", EE: "372", SZ: "268",
    ET: "251", FJ: "679", FI: "358", FR: "33", GF: "594", PF: "689", GA: "241", GM: "220", GE: "995", DE: "49", GH: "233", GI: "350", GR: "30",
    GL: "299", GD: "1", GP: "590", GT: "502", GN: "224", GW: "245", GY: "592", HT: "509", HN: "504", HK: "852", HU: "36", IS: "354", IN: "91",
    ID: "62", IR: "98", IQ: "964", IE: "353", IL: "972", IT: "39", JM: "1", JP: "81", JO: "962", KZ: "7", KE: "254", KW: "965", KG: "996",
    LA: "856", LV: "371", LB: "961", LS: "266", LR: "231", LY: "218", LI: "423", LT: "370", LU: "352", MO: "853", MG: "261", MW: "265", MY: "60",
    MV: "960", ML: "223", MT: "356", MQ: "596", MR: "222", MU: "230", MD: "373", MC: "377", MN: "976", ME: "382", MA: "212", MZ: "258", MM: "95",
    NA: "264", NP: "977", NL: "31", NC: "687", NZ: "64", NI: "505", NE: "227", NG: "234", MK: "389", NO: "47", OM: "968", PK: "92", PS: "970",
    PA: "507", PG: "675", PH: "63", PL: "48", PR: "1", QA: "974", RE: "262", RO: "40", RU: "7", RW: "250", KN: "1", LC: "1", VC: "1", SM: "378",
    ST: "239", SA: "966", SN: "221", RS: "381", SC: "248", SL: "232", SG: "65", SK: "421", SI: "386", SO: "252", ZA: "27", KR: "82", SS: "211",
    LK: "94", SD: "249", SR: "597", SE: "46", CH: "41", SY: "963", TW: "886", TJ: "992", TZ: "255", TH: "66", TL: "670", TG: "228", TT: "1",
    TN: "216", TR: "90", TM: "993", UG: "256", UA: "380", AE: "971", GB: "44", UZ: "998", VE: "58", VN: "84", YE: "967", ZM: "260", ZW: "263" };
  var PIN = ["BR", "PT", "US", "AR", "PY", "UY", "CL", "CO", "MX", "PE", "BO", "ES"]; /* no topo da lista */
  var BY_CODE = { "1": "US", "7": "RU", "39": "IT", "44": "GB" };
  Object.keys(CODES).forEach(function (k) { if (!BY_CODE[CODES[k]]) BY_CODE[CODES[k]] = k; });
  var regionName = (function () {
    try { var dn = new Intl.DisplayNames(["pt-BR"], { type: "region" }); return function (c) { try { return dn.of(c) || c; } catch (e) { return c; } }; }
    catch (e) { return function (c) { return c; }; }
  })();
  function flag(iso) { try { return String.fromCodePoint(127397 + iso.charCodeAt(0), 127397 + iso.charCodeAt(1)); } catch (e) { return iso; } }

  var phone = $("f-phone"), country = "BR";
  var ccBox = form.querySelector(".ph .cc"), ccSel = null, ccFace = null;
  if (ccBox) {
    ccSel = document.createElement("select");
    ccSel.id = "f-cc"; ccSel.setAttribute("aria-label", "País do telefone");
    var opt = function (parent, iso) { var o = document.createElement("option"); o.value = iso; o.textContent = flag(iso) + " " + regionName(iso) + " +" + CODES[iso]; parent.appendChild(o); };
    PIN.forEach(function (iso) { opt(ccSel, iso); });
    var all = document.createElement("optgroup"); all.label = "Todos os países";
    Object.keys(CODES).filter(function (i) { return PIN.indexOf(i) < 0; })
      .sort(function (a, b) { return regionName(a).localeCompare(regionName(b), "pt-BR"); })
      .forEach(function (iso) { opt(all, iso); });
    ccSel.appendChild(all);
    ccFace = document.createElement("span"); ccFace.className = "cc-face"; ccFace.setAttribute("aria-hidden", "true");
    ccBox.textContent = ""; ccBox.appendChild(ccFace); ccBox.appendChild(ccSel); ccBox.classList.add("cc-pick");
    ccSel.addEventListener("change", function () { setCountry(ccSel.value); phone.focus(); });
  }

  function maskBR(d) { return d.length > 2 ? "(" + d.slice(0, 2) + ") " + (d.length > 7 ? d.slice(2, d.length - 4) + "-" + d.slice(d.length - 4) : d.slice(2)) : d; }
  function national(v) { return country === "BR" ? digits(v) : String(v || "").replace(/\D/g, ""); }
  function padDoc() { /* no doc o código fica dentro do campo: abre espaço do tamanho dele */
    if (ccBox && getComputedStyle(ccBox).position === "absolute") phone.style.paddingLeft = (ccBox.offsetWidth + 12) + "px";
  }
  function setCountry(iso) {
    var was = national(phone.value);
    country = CODES[iso] ? iso : "BR";
    if (ccSel) ccSel.value = country;
    if (ccFace) ccFace.textContent = flag(country) + " +" + CODES[country];
    var br = country === "BR";
    phone.placeholder = br ? "(99) 99999-9999" : "Seu número";
    phone.maxLength = 20; /* com folga pra colar "+55 (11) 99999-9999" inteiro */
    phone.value = br ? maskBR(was.slice(0, 11)) : was;
    mark("r-phone", false);
    padDoc();
  }
  /* "+351 9…" / "00351…": os códigos de país não são prefixo um do outro,
     então o primeiro que bater é o certo */
  function detect(raw) {
    var d = raw.replace(/^\s*(\+|00)/, "").replace(/\D/g, "");
    for (var n = 1; n <= 3 && n <= d.length; n++) if (BY_CODE[d.slice(0, n)]) return { iso: BY_CODE[d.slice(0, n)], rest: d.slice(n) };
    return d.length > 3 ? { iso: country, rest: d } : null;
  }
  phone.addEventListener("input", function (e) {
    var raw = e.target.value;
    if (/^\s*(\+|00)/.test(raw)) {
      var hit = detect(raw);
      if (!hit) return; /* ainda digitando o código */
      if (hit.iso !== country || country !== "BR") setCountry(hit.iso);
      raw = hit.rest;
    }
    e.target.value = country === "BR" ? maskBR(digits(raw).slice(0, 11)) : raw.replace(/[^\d\s()-]/g, "").slice(0, 20);
  });
  setCountry("BR");
  window.addEventListener("load", padDoc);
  ["f-name", "f-phone", "f-email", "f-meli", "f-fat"].forEach(function (id) {
    $(id).addEventListener("input", function () { mark("r-" + id.slice(2), false); });
    $(id).addEventListener("change", function () { mark("r-" + id.slice(2), false); });
  });

  function validate(v) {
    var ok = true;
    function chk(id, good) { mark(id, !good); if (!good) ok = false; }
    chk("r-name", v.name.length >= 1);
    chk("r-phone", country === "BR" ? v.phone.length >= 10 && v.phone.length <= 11
      : v.phone.length >= 6 && v.phone.length + CODES[country].length <= 15);
    chk("r-email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email));
    chk("r-meli", !!v.meli);
    chk("r-fat", !!v.fat);
    chk("r-cb", v.cb);
    return ok;
  }

  function done() {
    if (SUCCESS_URL) { setTimeout(function () { location.href = SUCCESS_URL; }, 500); return; }
    form.hidden = true;
    var d = $("done");
    if (d) { d.hidden = false; d.scrollIntoView({ behavior: "smooth", block: "center" }); }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var v = {
      name: $("f-name").value.trim(), phone: national(phone.value), email: $("f-email").value.trim(),
      meli: $("f-meli").value, fat: $("f-fat").value, cb: $("f-cb").checked,
    };
    if (!validate(v)) { var b = form.querySelector(".bad"); if (b) b.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    var btn = form.querySelector("button[type=submit]"), st = form.querySelector(".status");
    sending = true; btn.disabled = true; btn.textContent = "Enviando…"; st.textContent = "";
    var body = {
      live: LIVE, submission_id: sid(),
      Name: v.name, Phone: "+" + CODES[country] + " " + (country === "BR" ? fmt(v.phone) : v.phone), Email: v.email,
      Meli_Shopee: v.meli, "Faturamento por mes": v.fat, checkbox: "yes",
      website: form.querySelector(".hp").value,
      utm: UTM, referrer: document.referrer || null, landing_url: location.href,
      attribution: window.jpAttribution ? window.jpAttribution() : null,
    };
    fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (x) {
        sending = false;
        if (x.j && x.j.ok) {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ event: "submit_" + FORM_ID });
          done();
          return;
        }
        btn.disabled = false; btn.textContent = BTN;
        st.textContent = x.status === 400 ? "Confira os campos e tente de novo." : "Não conseguimos enviar agora. Tente de novo em alguns segundos.";
      })
      .catch(function () {
        sending = false; btn.disabled = false; btn.textContent = BTN;
        st.textContent = "Sem conexão. Tente de novo.";
      });
  });

  /* CTA fixo some quando a ficha está na tela */
  var sticky = $("sticky");
  if (sticky && host && "IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { sticky.classList.toggle("hide", en[0].isIntersecting); }, { rootMargin: "0px 0px -15% 0px" }).observe(host);
  }

  /* Autolive (Karolina, 15.12): a live é todo dia às 19h de Brasília, como o bollico-15
     na Tilda. O timer conta até as 19h de hoje; passou das 19h, conta até as 19h de amanhã,
     e as datas da página mudam junto. Brasília é UTC−3 o ano todo (sem horário de verão
     desde 2019), então 19h = 22h UTC. */
  var LIVE_UTC_HOUR = 22, BRT = 3 * 3600000, DAY = 86400000;
  var WD = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function nextLive(now) {
    var t = new Date(now); t.setUTCHours(LIVE_UTC_HOUR, 0, 0, 0);
    return t.getTime() > now ? t.getTime() : t.getTime() + DAY;
  }
  function labels(T, now) {
    var rel = Math.floor((T - BRT) / DAY) - Math.floor((now - BRT) / DAY) === 0 ? "hoje" : "amanhã";
    var b = new Date(T - BRT), dm = p2(b.getUTCDate()) + "/" + p2(b.getUTCMonth() + 1);
    return {
      word: rel, Word: cap(rel), WORD: rel.toUpperCase(), date: dm,
      short: cap(rel) + ", " + dm,                                                         /* Hoje, 15/12 */
      mid: cap(rel) + ", " + b.getUTCDate() + " de " + MES[b.getUTCMonth()],              /* Hoje, 15 de dezembro */
      long: cap(rel) + ", " + WD[b.getUTCDay()] + ", " + b.getUTCDate() + " de " + MES[b.getUTCMonth()], /* Hoje, terça-feira, 15 de dezembro */
    };
  }
  function gcal(T) {
    var f = function (ms) { return new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, ""); };
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("Live: pedido de estoque para janeiro com Gabriel Bollico") +
      "&dates=" + f(T) + "/" + f(T + 90 * 60000) +
      "&details=" + encodeURIComponent("Ao vivo: a IA monta um pedido de estoque para janeiro e Gabriel Bollico corrige. O link chega no WhatsApp.");
  }
  var cd = document.querySelectorAll("[data-countdown]"), shownT = 0;
  function tick() {
    var now = Date.now(), T = nextLive(now);
    if (T !== shownT) {
      shownT = T;
      var L = labels(T, now);
      var ws = document.querySelectorAll("[data-when]");
      for (var j = 0; j < ws.length; j++) { var v = L[ws[j].getAttribute("data-when")]; if (v) ws[j].textContent = v; }
      var cs = document.querySelectorAll("a[data-cal]");
      for (var k = 0; k < cs.length; k++) cs[k].href = gcal(T);
    }
    var s = Math.max(0, Math.floor((T - now) / 1000));
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    for (var i = 0; i < cd.length; i++) {
      var el = cd[i];
      var set = function (key, val) { var n = el.querySelector("[data-" + key + "]"); if (n) n.textContent = val; };
      set("d", p2(d)); set("h", p2(h)); set("m", p2(m)); set("s", p2(ss));
      el.classList.remove("is-live");
    }
  }
  tick(); setInterval(tick, 1000);
})();
