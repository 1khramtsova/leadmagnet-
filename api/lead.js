/* POST /api/lead — the only server-side surface of the lead-magnet kits.
 *
 * Forwards a lead to the Make scenario in LEADMAGNET_WEBHOOK_URL with the same
 * field names as the Raspadinha route (Name, Phone, Email, Meli_Shopee,
 * "Faturamento por mes"...), so one Make mapping serves both, plus two hidden
 * fields: page = "leadmagnet" and leadmagnet = "leadmagnet-<slug>".
 *
 * The hook lives in env, never in the page: a URL in client code gets scraped
 * and spammed. Without the env var the route answers 503 not_configured.
 */

const KITS = new Set([
  "anuncio-pronto",
  "raio-x-concorrente",
  "cacador-de-produto",
  "lucro-escondido",
  "estoque-parado", // 10 prompts pra girar estoque parado (/estoque-parado), dezembro de 2026
  "calculadora-reforma", // Calculadora da Reforma 2027 (/calculadora-reforma e a landing /reforma-2027)
  "presente-natal", // Presente de Natal da JoomPulse: todos os lead magnets num pacote (/presente-natal), dezembro de 2026
]);

/* Live landings hosted here instead of Tilda. Every value is copied from that
   live's Tilda form so Make cannot tell the two apart: the hidden `page`, the
   zero-block form id ("form" + rec id) and the Tilda project id that prefixes
   tranid. Source: br.joompulse.com/resenha3, rec6262311103, project 10871411. */
const LIVES = {
  resenha3: { page: "masterclassresenha031226", formid: "form6262311103", projectid: "10871411" }, // Resenha dos Vendedores #3, 03.12.2026
  // Live Gabriel Bollico, 09.12.2026 (/bollico16, /bollico16-ia, /bollico16-doc):
  // the Resenha form with only `page` changed (Karolina, 04.12).
  live091226: { page: "live091226", formid: "form6262311103", projectid: "10871411" },
  // All three Bollico landings from 10.12 (Karolina); live091226 stays for pages cached before that.
  "auto-bollico16-ia": { page: "auto-bollico16-ia", formid: "form6262311103", projectid: "10871411" },
  // Live Thiago Franco, 17.12.2026 (/franco1712, /franco1712-vaga, /franco1712-equipe): same form, page live171226.
  live171226: { page: "live171226", formid: "form6262311103", projectid: "10871411" },
  // Resenha dos Vendedores de Ano Novo, 18.12.2026 (/resenha-virada): same form, page live181226 (Karolina, 16.12).
  live181226: { page: "live181226", formid: "form6262311103", projectid: "10871411" },
  // Virada dos Sellers 2027, live Anele Bragante, 22.12.2026 (/anele2212): same form, page live221226 (Karolina, 17.12).
  live221226: { page: "live221226", formid: "form6262311103", projectid: "10871411" },
  // Autolive da Anele, todo dia às 19h desde 23.12.2026 (/anele2212): same form, page auto-anele-bragante (Karolina, 23.12).
  "auto-anele-bragante": { page: "auto-anele-bragante", formid: "form6262311103", projectid: "10871411" },
};

/* Airtable choice names, byte-for-byte with Raspadinha (public/index.html). */
const MELI_SHOPEE = [
  "Só no Mercado Livre",
  "Só na Shopee",
  "Nos dois (Mercado Livre e Shopee)",
  "Estou começando / Outro",
];
const NOT_SELLING_YET = "Estou começando / Outro";
const REVENUE = [
  "Menos de R$ 25.000",
  "R$ 25.000 – 100.000",
  "R$ 100.000 – 500.000",
  "R$ 500.000 – 2.500.000",
  "Mais de R$ 2.500.000",
];

const ALLOWED_ORIGINS = [/^https:\/\/br\.joompulse\.net$/, /^https:\/\/leadmagnet[a-z0-9-]*\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const DEADLINE_MS = 8000;

const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) || null : null);
const pick = (v, list) => (list.includes(v) ? v : null);

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, reason: "method" });
  }
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.some((re) => re.test(origin))) {
    return res.status(403).json({ ok: false, reason: "origin" });
  }

  let b = req.body;
  if (typeof b === "string") {
    try { b = JSON.parse(b); } catch { b = null; }
  }
  if (!b || typeof b !== "object") return res.status(400).json({ ok: false, reason: "body" });

  /* Honeypot: a bot fills every input, a person never sees this one. Answer
     ok so the bot moves on, but forward nothing. */
  if (b.website) return res.status(200).json({ ok: true });

  const slug = typeof b.kit === "string" ? b.kit : "";
  const liveSlug = typeof b.live === "string" && Object.prototype.hasOwnProperty.call(LIVES, b.live) ? b.live : "";
  if (!liveSlug && !KITS.has(slug)) return res.status(400).json({ ok: false, reason: "kit" });

  const payload = {
    submission_id: text(b.submission_id, 64),
    Name: text(b.Name, 120),
    Phone: text(b.Phone, 120),
    Email: text(b.Email, 160),
    Meli_Shopee: pick(b.Meli_Shopee, MELI_SHOPEE),
    Business_type: null,
    "Quantos colaboradores": null,
    "Faturamento por mes": pick(b["Faturamento por mes"], REVENUE),
    "Usou analiticos antes": null,
    Offline_event_in_form: null,
  };

  const missing = ["Name", "Phone", "Email", "Meli_Shopee", "Faturamento por mes"].filter((k) => !payload[k]);
  /* "+376 312345" is a full Andorran number; a bare number is Brazilian (DDD + 8–9). */
  if ((payload.Phone || "").replace(/\D/g, "").length < (/^\+/.test(payload.Phone || "") ? 8 : 10)) missing.push("Phone");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.Email || "")) missing.push("Email");
  if (missing.length) return res.status(400).json({ ok: false, reason: "incomplete", missing: [...new Set(missing)] });

  const u = b.utm && typeof b.utm === "object" ? b.utm : {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) payload[k] = text(u[k], 200);
  payload.referrer = text(b.referrer, 500);
  payload.landing_url = text(b.landing_url, 500);

  /* Meta CAPI / ads attribution, read by shared/jp-track.js. COOKIES is the raw
     cookie string under the same name the Tilda contract uses; event_id equals
     the pixel Lead's eventID so Meta dedupes browser and server events. */
  const a = b.attribution && typeof b.attribution === "object" ? b.attribution : {};
  payload.fbp = text(a.fbp, 128);
  payload.fbc = text(a.fbc, 512);
  payload.fbclid = text(a.fbclid, 512);
  payload.gclid = text(a.gclid, 512);
  payload.ttclid = text(a.ttclid, 512);
  payload.COOKIES = text(a.cookies, 4000);
  payload.user_agent = text(a.user_agent, 500) || text(req.headers["user-agent"], 500);
  payload.client_ip_address = text(String(req.headers["x-forwarded-for"] || "").split(",")[0], 64);
  payload.event_id = payload.submission_id;
  payload.event_source_url = payload.landing_url;

  const hook = process.env.LEADMAGNET_WEBHOOK_URL;
  if (!hook) {
    console.error("LEADMAGNET_WEBHOOK_URL is not set");
    return res.status(503).json({ ok: false, reason: "not_configured" });
  }

  /* Live landing: send exactly what that live's Tilda form sends to the hook —
     the same field names and values, the same Tilda extras (tranid, formid,
     COOKIES, utm_*), urlencoded like Tilda — and nothing else. */
  if (liveSlug) {
    if (b.checkbox !== "yes") return res.status(400).json({ ok: false, reason: "incomplete", missing: ["checkbox"] });
    const L = LIVES[liveSlug];
    const t = {
      name: payload.Name,
      phone: intl(payload.Phone),
      email: payload.Email,
      "meli-shopee": payload.Meli_Shopee,
      faturamento: payload["Faturamento por mes"],
      checkbox: "yes",
      page: L.page,
      tranid: L.projectid + ":" + String(Date.now()).slice(-7) + String(Math.floor(Math.random() * 1000)).padStart(3, "0"),
      formid: L.formid,
    };
    if (payload.COOKIES) t.COOKIES = payload.COOKIES;
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) if (payload[k]) t[k] = payload[k];
    return forward(res, hook, new URLSearchParams(t).toString(), "application/x-www-form-urlencoded; charset=UTF-8");
  }

  /* The two hidden fields this route exists for: `page` and `leadmagnet`, the same
     pair the Tilda form on /50-prompts carries. `leadmagnet` is the Name of the row
     in the Airtable Leadmagnets table. The forms now carry them as real hidden inputs;
     the values are still set here from the kit, so a page cannot send a wrong code. */
  payload.page = "leadmagnet";
  payload.leadmagnet = "leadmagnet-" + slug;
  if ((b.page && b.page !== payload.page) || (b.leadmagnet && b.leadmagnet !== payload.leadmagnet)) {
    console.error("hidden fields differ from the kit:", slug, text(b.page, 60), text(b.leadmagnet, 80));
  }

  /* The "Lead from Tilda" contract: the hook feeds that scenario (2229138), whose
     modules read these exact lowercase names — HubSpot, Airtable and the CAPI
     conversion all key off them, and the capitalised Raspadinha names above reach
     nothing there. Same field set as the Tilda form on /50-prompts. */
  payload.name = payload.Name;
  payload.phone = intl(payload.Phone);
  payload.email = payload.Email;
  payload["meli-shopee"] = payload.Meli_Shopee;
  payload.faturamento = payload["Faturamento por mes"];
  payload.tranid = payload.submission_id;
  payload.formid = "leadmagnet-" + slug;

  payload.is_mql = payload.Meli_Shopee !== NOT_SELLING_YET;
  payload.form = "leadmagnet-" + slug;
  payload.source = "leadmagnet-" + slug;
  payload.submitted_at = new Date().toISOString();

  return forward(res, hook, JSON.stringify(payload), "application/json");
};

/* The page sends the number with its country code ("+55 (11) 99999-9999",
   "+351 912345678") since the Bollico 9/12 landings let you pick the country;
   older pages send it bare, and bare means Brazil. */
function intl(phone) {
  return /^\+\d/.test(phone || "") ? phone : "+55 " + phone;
}

async function forward(res, hook, body, contentType) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), DEADLINE_MS);
  try {
    const r = await fetch(hook, {
      method: "POST",
      headers: { "Content-Type": contentType },
      body,
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!r.ok) {
      console.error("make answered", r.status);
      return res.status(502).json({ ok: false, reason: "upstream" });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    clearTimeout(timer);
    console.error("make unreachable:", e.name, e.message);
    return res.status(504).json({ ok: false, reason: "timeout" });
  }
}
