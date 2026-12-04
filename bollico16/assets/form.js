/* Ficha de inscrição — live Gabriel Bollico, 9/12/2026.
   Uma lógica pras três versões do lendingue (/bollico16, /bollico16-ia,
   /bollico16-doc). Cada página define antes deste script:

     window.LIVE_FORM = { variant: "brilho" | "ia" | "doc", button: "texto do botão" };

   A forma é a mesma da resenha3, só muda o page (live091226): POST /api/lead
   com live = "live091226"; o servidor repassa pro Make exatamente o que a
   forma Tilda manda (page, formid, tranid, COOKIES, utm_*). As versões A/B/C
   se separam no CRM pelo utm_content = nome do conjunto (_lpA / _lpB / _lpC). */
(function () {
  "use strict";
  var CFG = window.LIVE_FORM || {};
  var LIVE = "live091226";
  var FORM_ID = "form6262311103"; /* mesma forma Tilda da resenha3 (projeto 10871411) */
  /* Depois do envio vai direto pro grupo da live no WhatsApp (Karolina, 04.12),
     como na resenha3. Vazio = mostra a confirmação aqui mesmo. */
  var SUCCESS_URL = "https://chat.whatsapp.com/DI8dgVMEv6QE8VmoVkNwei";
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

  /* máscara BR como a da Tilda: (99) 99999-9999 */
  $("f-phone").addEventListener("input", function (e) {
    var d = digits(e.target.value).slice(0, 11);
    e.target.value = d.length > 2 ? "(" + d.slice(0, 2) + ") " + (d.length > 7 ? d.slice(2, d.length - 4) + "-" + d.slice(d.length - 4) : d.slice(2)) : d;
  });
  ["f-name", "f-phone", "f-email", "f-meli", "f-fat"].forEach(function (id) {
    $(id).addEventListener("input", function () { mark("r-" + id.slice(2), false); });
    $(id).addEventListener("change", function () { mark("r-" + id.slice(2), false); });
  });

  function validate(v) {
    var ok = true;
    function chk(id, good) { mark(id, !good); if (!good) ok = false; }
    chk("r-name", v.name.length >= 1);
    chk("r-phone", v.phone.length >= 10 && v.phone.length <= 11);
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
      name: $("f-name").value.trim(), phone: digits($("f-phone").value), email: $("f-email").value.trim(),
      meli: $("f-meli").value, fat: $("f-fat").value, cb: $("f-cb").checked,
    };
    if (!validate(v)) { var b = form.querySelector(".bad"); if (b) b.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    var btn = form.querySelector("button[type=submit]"), st = form.querySelector(".status");
    sending = true; btn.disabled = true; btn.textContent = "Enviando…"; st.textContent = "";
    var body = {
      live: LIVE, submission_id: sid(),
      Name: v.name, Phone: fmt(v.phone), Email: v.email,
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

  /* contagem regressiva até quarta, 9/12, 19h de Brasília (22h UTC) */
  var cd = document.querySelectorAll("[data-countdown]");
  if (cd.length) {
    var T = Date.UTC(2026, 11, 9, 22, 0, 0);
    var tick = function () {
      var s = Math.max(0, Math.floor((T - Date.now()) / 1000));
      var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
      var p = function (n) { return (n < 10 ? "0" : "") + n; };
      for (var i = 0; i < cd.length; i++) {
        var el = cd[i];
        var set = function (k, val) { var n = el.querySelector("[data-" + k + "]"); if (n) n.textContent = val; };
        set("d", p(d)); set("h", p(h)); set("m", p(m)); set("s", p(ss));
        el.classList.toggle("is-live", s === 0);
      }
    };
    tick(); setInterval(tick, 1000);
  }
})();
