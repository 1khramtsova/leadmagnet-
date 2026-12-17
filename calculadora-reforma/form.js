/* ---------------------------------------------------------------
   Calculadora da Reforma 2027 — form.js

   The lead form of this page. Same contract as shared/kit.js (which is
   written for prompt kits and is NOT edited or loaded here):

     POST /api/lead, JSON:
       { kit, submission_id, Name, Phone, Email, Meli_Shopee,
         "Faturamento por mes", website (honeypot), utm, referrer,
         landing_url, attribution: window.jpAttribution() }
     on { ok: true }:
       window.jpLead(submission_id, { content_name: "leadmagnet-<slug>" })
       unlock the material (callback) and send the visitor to WhatsApp at once
       with «Quero receber meu material gratuito: <name>». The pixel Lead is
       fired at submit, not here, so there is no pause before the redirect.
     ?acesso=liberado opens the page unlocked, with no form (the link
       WhatsApp sends back).

   Nothing is stored in the browser: no localStorage, no sessionStorage.
   Q1 / Q2 option strings are byte-for-byte those of shared/kit.js and
   api/lead.js (tests/calculadora-reforma/calc.test.js compares them).

   Usage:
     var form = window.ReformaForm.create({ slug, name, onUnlock: fn(fresh) });
     form.mount(hostElement, { title, sub, cta, fine, revenue });
     form.unlocked · form.viaLink · form.whatsapp
   --------------------------------------------------------------- */
(function () {
  "use strict";

  var Q1 = { key: "Meli_Shopee", title: "Onde você vende hoje?",
    options: ["Só no Mercado Livre", "Só na Shopee", "Nos dois (Mercado Livre e Shopee)", "Estou começando / Outro"] };
  var Q2 = { key: "Faturamento por mes", title: "Qual é o faturamento mensal do seu negócio?",
    options: ["Menos de R$ 25.000", "R$ 25.000 – 100.000", "R$ 100.000 – 500.000", "R$ 500.000 – 2.500.000", "Mais de R$ 2.500.000"] };
  /* upper bound (R$ a month) of each Q2 option but the last: used only to
     pre-select the answer from the revenue typed in the calculator */
  var Q2_UPPER = [25000, 100000, 500000, 2500000];

  var WA_PHONE = "5511939265561";
  var WA_PHRASE = "Quero receber meu material gratuito: ";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function sid() {
    try { return crypto.randomUUID(); } catch (e) { return "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  }
  function utm() {
    var q = new URLSearchParams(location.search), out = {};
    UTM_KEYS.forEach(function (k) { out[k] = q.get(k) || null; });
    return out;
  }
  function maskPhone(v) {
    var d = v.replace(/\D/g, "").slice(0, 11);
    if (d.length <= 2) return d.length ? "(" + d : "";
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }
  function revenueOption(revenue) {
    if (!(revenue > 0)) return "";
    for (var i = 0; i < Q2_UPPER.length; i++) if (revenue < Q2_UPPER[i]) return Q2.options[i];
    return Q2.options[Q2.options.length - 1];
  }

  function create(cfg) {
    var UTM = utm();
    var viaLink = new URLSearchParams(location.search).get("acesso") === "liberado";
    var api = {
      unlocked: viaLink,
      viaLink: viaLink,
      whatsapp: "https://api.whatsapp.com/send/?phone=" + WA_PHONE + "&text="
        + encodeURIComponent(WA_PHRASE + (cfg.name || cfg.slug)) + "&type=phone_number&app_absent=0",
      mount: mount
    };
    var host = null, text = {}, sending = false, lastSid = null;
    var contact = { name: "", phone: "", email: "" }, answers = {};

    function field(id, label, type, ph, ac) {
      return '<label class="rf-field" id="rf-f-' + id + '"><span class="rf-label">' + label + "</span>"
        + '<input class="rf-input" id="rf-' + id + '" type="' + type + '" placeholder="' + ph + '" autocomplete="' + ac + '"'
        + (type === "email" ? ' autocapitalize="off" spellcheck="false" inputmode="email"' : "")
        + (type === "tel" ? ' inputmode="tel"' : "") + ' value="' + esc(contact[id]) + '">'
        + '<span class="rf-err" aria-live="polite"></span></label>';
    }
    function select(q, n) {
      return '<label class="rf-field rf-q" id="rf-q-' + n + '"><span class="rf-label">' + q.title + "</span>"
        + '<span class="rf-sel"><select class="rf-input rf-select" data-q="' + esc(q.key) + '">'
        + '<option value="" disabled' + (answers[q.key] ? "" : " selected") + ">Escolha uma opção</option>"
        + q.options.map(function (o) {
          /* explicit value: Chrome's translator rewrites the option text, not the value */
          return '<option value="' + esc(o) + '"' + (answers[q.key] === o ? " selected" : "") + ">" + esc(o) + "</option>";
        }).join("")
        + '</select></span><span class="rf-err" aria-live="polite"></span></label>';
    }

    function mount(el, t) {
      host = el; text = t || {};
      if (!host) return;
      if (api.unlocked) { renderDone(); return; }
      if (!answers[Q2.key] && text.revenue) answers[Q2.key] = revenueOption(text.revenue);
      host.innerHTML = '<form class="rf" novalidate>'
        + '<h3 class="rf-head">' + (text.title || "Pra onde mando teu resultado?") + "</h3>"
        + (text.sub ? '<p class="rf-sub">' + text.sub + "</p>" : "")
        + field("name", "Seu nome", "text", "Maria Silva", "name")
        + field("phone", "Seu WhatsApp", "tel", "(11) 99999-9999", "tel")
        + field("email", "Seu e-mail", "email", "maria@loja.com.br", "email")
        + select(Q1, "1") + select(Q2, "2")
        + '<input type="text" name="website" tabindex="-1" autocomplete="off" class="rf-hp" aria-hidden="true">'
        /* the two hidden fields, as on the Tilda form: page = leadmagnet and leadmagnet = the Name in the Leadmagnets table */
        + '<input type="hidden" name="page" value="leadmagnet">'
        + '<input type="hidden" name="leadmagnet" value="leadmagnet-' + esc(cfg.slug) + '">'
        + '<button class="rf-submit" type="submit">' + (text.cta || "Ver meu resultado") + "</button>"
        + '<p class="rf-status" role="status"></p>'
        + '<p class="rf-fine">' + (text.fine || "") + ' Nós processamos seus dados de acordo com a nossa <a href="https://joompulse.com/policy" target="_blank" rel="noopener">política de privacidade</a>.</p>'
        + "</form>";
      var f = host.querySelector("form");
      ["name", "phone", "email"].forEach(function (id) {
        var i = f.querySelector("#rf-" + id);
        i.addEventListener("input", function () {
          if (id === "phone") i.value = maskPhone(i.value);
          contact[id] = i.value; setErr("rf-f-" + id, "");
        });
      });
      f.addEventListener("change", function (e) {
        var s = e.target.closest(".rf-select"); if (!s) return;
        answers[s.getAttribute("data-q")] = s.value;
        setErr(s.closest(".rf-q").id, "");
      });
      f.addEventListener("submit", submit);
    }

    function setErr(id, msg) {
      var box = document.getElementById(id); if (!box) return;
      box.classList.toggle("rf-bad", !!msg);
      box.querySelector(".rf-err").textContent = msg;
    }
    function validate() {
      var ok = true;
      function chk(id, good, msg) { setErr(id, good ? "" : msg); if (!good) ok = false; }
      chk("rf-f-name", contact.name.trim().length >= 2, "Digite seu nome.");
      chk("rf-f-phone", contact.phone.replace(/\D/g, "").length >= 10, "Digite um WhatsApp válido com DDD.");
      chk("rf-f-email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim()), "Digite um e-mail válido.");
      chk("rf-q-1", !!answers[Q1.key], "Escolha uma opção.");
      chk("rf-q-2", !!answers[Q2.key], "Escolha uma opção.");
      return ok;
    }

    function submit(e) {
      e.preventDefault();
      /* re-read the fields: browser autofill does not always fire «input» */
      ["name", "phone", "email"].forEach(function (id) { var i = document.getElementById("rf-" + id); if (i) contact[id] = i.value; });
      host.querySelectorAll(".rf-select").forEach(function (s) { if (s.value) answers[s.getAttribute("data-q")] = s.value; });
      if (sending) return;
      if (!validate()) {
        var bad = host.querySelector(".rf-bad");
        if (bad) { bad.scrollIntoView({ behavior: "smooth", block: "center" }); var inp = bad.querySelector("input, select"); if (inp) inp.focus({ preventScroll: true }); }
        return;
      }
      var f = e.target, btn = f.querySelector(".rf-submit"), st = f.querySelector(".rf-status");
      sending = true; btn.disabled = true; btn.classList.add("rf-loading"); st.textContent = "";
      var body = {
        kit: cfg.slug, submission_id: sid(),
        Name: contact.name.trim(), Phone: contact.phone.trim(), Email: contact.email.trim(),
        Meli_Shopee: answers[Q1.key], "Faturamento por mes": answers[Q2.key],
        website: f.querySelector(".rf-hp").value,
        page: f.querySelector('[name="page"]').value, leadmagnet: f.querySelector('[name="leadmagnet"]').value,
        utm: UTM, referrer: document.referrer || null, landing_url: location.href,
        attribution: window.jpAttribution ? window.jpAttribution() : null
      };
      lastSid = body.submission_id;
      /* The pixel Lead leaves now, while the server is answering, so nothing has to
         wait for it afterwards. eventID = submission_id: Meta dedupes it with the CAPI one (Make). */
      if (window.jpLead) window.jpLead(lastSid, { content_name: "leadmagnet-" + cfg.slug });
      fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); })
        .then(function (x) {
          sending = false;
          if (x.j && x.j.ok) { unlock(); return; }
          btn.disabled = false; btn.classList.remove("rf-loading");
          st.textContent = x.status === 400
            ? "Confira os campos e tente de novo."
            : "Não conseguimos enviar agora. Tente de novo em alguns segundos.";
        })
        .catch(function () {
          sending = false; btn.disabled = false; btn.classList.remove("rf-loading");
          st.textContent = "Sem conexão. Tente de novo.";
        });
    }

    function renderDone() {
      if (!host) return;
      host.innerHTML = api.viaLink ? "" : '<div class="rf rf-done">'
        + '<h3 class="rf-head">' + (text.doneTitle || "Resultado liberado.") + "</h3>"
        + "<p>" + (text.doneText || "") + "</p>"
        + '<a class="rf-submit" href="' + api.whatsapp + '">' + (text.doneCta || "Receber no WhatsApp") + "</a></div>";
    }

    function unlock() {
      api.unlocked = true;
      document.documentElement.classList.add("calc-open");
      renderDone();
      if (cfg.onUnlock) cfg.onUnlock(true);
      /* straight to WhatsApp: the pixel was sent at submit, there is no pause to wait out.
         A page may ask for a short delay (cfg.redirectDelay, ms) when it has something to show
         first, as the Christmas gift page does with its opening animation. Default: none. */
      var go = function () { location.href = api.whatsapp; };
      if (cfg.redirectDelay > 0) setTimeout(go, cfg.redirectDelay); else go();
    }

    if (viaLink) document.documentElement.classList.add("calc-open");
    return api;
  }

  window.ReformaForm = { create: create, Q1: Q1, Q2: Q2 };
})();
