// =====================================================
// ARTIFICIAL INQUIRIES — Cloudflare Worker
// Proxy Omeka S + connexion utilisateur (Omeka, CAS Paris 8, GitHub, Google)
//
// Secrets à créer dans Cloudflare (Settings → Variables and Secrets) :
//   SESSION_SECRET        une longue phrase aléatoire (signe les sessions)
//   OMEKA_KEY_IDENTITY    clé API Omeka « de service » (CAS, GitHub, Google)
//   OMEKA_KEY_CREDENTIAL
//   GOOGLE_CLIENT_ID      application Google (Google Cloud Console)
//   GOOGLE_CLIENT_SECRET
//   GITHUB_CLIENT_ID      OAuth App GitHub (Settings → Developer settings)
//   GITHUB_CLIENT_SECRET
//
// Connexion Omeka : l'utilisateur saisit SES clés, aucune clé de service.
// Connexion CAS / GitHub / Google : l'identité est vérifiée par le service,
// puis le Worker agit dans Omeka avec la clé de service.
// =====================================================

const OMEKA_API = "https://humanum-p8.fr/omk_artificialinquiries/api";
const FRONT_URL = "https://kasdiines.github.io/ArtificialInquiries_13/response.html";
const CAS_BASE = "https://cas.univ-paris8.fr/cas";
const SESSION_HOURS = 8;

const ALLOWED_ORIGINS = [
  "https://kasdiines.github.io",
  "http://localhost",
  "http://127.0.0.1",
];

// Vocabulaire commun
const CLASS_TERM = "artinq:OeuvreExemplaire";
const TERMS = {
  title: "dcterms:title",
  description: "dcterms:description",
  domain: "artinq:domaineProfessionnel",
  url: "artinq:url",
  // Exercice 13 : évaluation complète (Ex13a + Ex13b) en JSON
  ex13: "artinq:evaluationPerformance",
  // Ex13b : les blancs qui ont une propriété dans le vocabulaire commun
  primaryContribution: "artinq:contributionPrincipale",
  distinctiveSolution: "artinq:solutionDistinctive",
  professionalValues: "artinq:valeursProfessionnelles",
  aspectToEmulate: "artinq:aspectAImiter",
};

// Clés de l'Ex13b à recopier depuis input.blanks
const BLANK_KEYS = ["primaryContribution", "distinctiveSolution", "professionalValues", "aspectToEmulate"];
const EX13_MAX_LENGTH = 20000;

// Nom EXACT du modèle de ressource commun. Laisser vide tant qu'il n'est pas connu.
const TEMPLATE_LABEL = "";


// =====================================================
// OUTILS
// =====================================================

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Accept, Authorization, X-Omeka-Key-Identity, X-Omeka-Key-Credential",
    "Vary": "Origin",
  };
}

function reply(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}

function redirect(location, extraHeaders = {}) {
  return new Response(null, { status: 302, headers: { Location: location, ...extraHeaders } });
}

// Retour vers la page avec un message d'erreur
function backWithError(message) {
  return redirect(FRONT_URL + "#error=" + encodeURIComponent(message), {
    "Set-Cookie": "oauth_state=; Path=/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
  });
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(str) {
  let s = str.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}

function randomString() {
  return b64url(crypto.getRandomValues(new Uint8Array(24)));
}

function getCookie(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return match ? match[1] : "";
}


// =====================================================
// SESSIONS SIGNÉES (CAS, GitHub, Google)
// =====================================================

async function hmacKey(env) {
  if (!env.SESSION_SECRET) throw new HttpError(500, "SESSION_SECRET manquant dans le Worker.");
  return crypto.subtle.importKey("raw", encoder.encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function makeToken(user, env) {
  const payload = b64url(encoder.encode(JSON.stringify({
    ...user,
    exp: Date.now() + SESSION_HOURS * 3600 * 1000,
  })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(env), encoder.encode(payload)));
  return payload + "." + b64url(sig);
}

async function readToken(token, env) {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  let ok = false;
  try {
    ok = await crypto.subtle.verify("HMAC", await hmacKey(env), b64urlDecode(sig), encoder.encode(payload));
  } catch (_) { return null; }
  if (!ok) return null;
  const data = JSON.parse(decoder.decode(b64urlDecode(payload)));
  return data.exp && data.exp > Date.now() ? data : null;
}

async function finishLogin(user, env) {
  const token = await makeToken(user, env);
  return redirect(FRONT_URL + "#token=" + encodeURIComponent(token), {
    "Set-Cookie": "oauth_state=; Path=/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
  });
}

function startOAuth(authorizeUrl) {
  const state = randomString();
  authorizeUrl.searchParams.set("state", state);
  return redirect(authorizeUrl.toString(), {
    "Set-Cookie": `oauth_state=${state}; Path=/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
  });
}

function checkState(request, url) {
  const expected = getCookie(request, "oauth_state");
  if (!expected || expected !== url.searchParams.get("state")) {
    throw new HttpError(400, "Connexion expirée ou invalide, recommence.");
  }
  const code = url.searchParams.get("code");
  if (!code) throw new HttpError(400, "Connexion annulée.");
  return code;
}


// =====================================================
// ROUTES DE CONNEXION : /auth/...
// =====================================================

async function handleAuth(request, env, url) {
  const self = url.origin;
  const path = url.pathname;

  // ---------- CAS Paris 8 ----------
  if (path === "/auth/cas") {
    const service = self + "/auth/cas/callback";
    return redirect(CAS_BASE + "/login?service=" + encodeURIComponent(service));
  }
  if (path === "/auth/cas/callback") {
    const ticket = url.searchParams.get("ticket");
    if (!ticket) throw new HttpError(400, "Connexion CAS annulée.");
    const service = self + "/auth/cas/callback";
    const check = await fetch(CAS_BASE + "/serviceValidate?service=" + encodeURIComponent(service)
      + "&ticket=" + encodeURIComponent(ticket));
    const xml = await check.text();
    const match = xml.match(/<cas:user>\s*([^<]+?)\s*<\/cas:user>/);
    if (!match) throw new HttpError(401, "Le CAS Paris 8 a refusé la connexion.");
    return finishLogin({ provider: "CAS Paris 8", id: match[1], name: match[1] }, env);
  }

  // ---------- GitHub ----------
  if (path === "/auth/github") {
    if (!env.GITHUB_CLIENT_ID) throw new HttpError(500, "GITHUB_CLIENT_ID manquant dans le Worker.");
    const u = new URL("https://github.com/login/oauth/authorize");
    u.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
    u.searchParams.set("redirect_uri", self + "/auth/github/callback");
    u.searchParams.set("scope", "read:user");
    return startOAuth(u);
  }
  if (path === "/auth/github/callback") {
    const code = checkState(request, url);
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: self + "/auth/github/callback",
      }),
    });
    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) throw new HttpError(401, "GitHub a refusé la connexion.");
    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: "Bearer " + tokenData.access_token,
        Accept: "application/vnd.github+json",
        "User-Agent": "artificial-inquiries",
      },
    });
    const gh = await userResponse.json();
    if (!gh.login) throw new HttpError(401, "Profil GitHub illisible.");
    return finishLogin({ provider: "GitHub", id: gh.login, name: gh.name || gh.login }, env);
  }

  // ---------- Google ----------
  if (path === "/auth/google") {
    if (!env.GOOGLE_CLIENT_ID) throw new HttpError(500, "GOOGLE_CLIENT_ID manquant dans le Worker.");
    const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    u.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
    u.searchParams.set("redirect_uri", self + "/auth/google/callback");
    u.searchParams.set("response_type", "code");
    u.searchParams.set("scope", "openid email profile");
    u.searchParams.set("prompt", "select_account");
    return startOAuth(u);
  }
  if (path === "/auth/google/callback") {
    const code = checkState(request, url);
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        code,
        redirect_uri: self + "/auth/google/callback",
        grant_type: "authorization_code",
      }),
    });
    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) throw new HttpError(401, "Google a refusé la connexion.");
    const userResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: "Bearer " + tokenData.access_token },
    });
    const g = await userResponse.json();
    if (!g.email) throw new HttpError(401, "Profil Google illisible.");
    // On garde l'identifiant Google (sub) et non l'e-mail : le participant est public dans Omeka
    return finishLogin({ provider: "Google", id: g.sub || g.email, name: g.name || g.email }, env);
  }

  throw new HttpError(404, "Adresse de connexion inconnue.");
}


// =====================================================
// QUI EST CONNECTÉ ? → clés à utiliser pour Omeka
// =====================================================

async function resolveKeys(request, env) {
  return (await resolveAccess(request, env)).keys;
}

// Renvoie { keys, user } : les clés Omeka à utiliser et l'utilisateur connecté
async function resolveAccess(request, env) {
  // CAS, GitHub ou Google : session signée + clé de service
  const auth = request.headers.get("Authorization") || "";
  if (auth.startsWith("Bearer ")) {
    const user = await readToken(auth.slice(7), env);
    if (!user) throw new HttpError(401, "Session expirée ou invalide : reconnecte-toi.");
    if (!env.OMEKA_KEY_IDENTITY || !env.OMEKA_KEY_CREDENTIAL) {
      throw new HttpError(500, "Clé de service Omeka absente du Worker.");
    }
    return {
      keys: { identity: env.OMEKA_KEY_IDENTITY, credential: env.OMEKA_KEY_CREDENTIAL },
      user: { provider: user.provider, id: String(user.id), name: user.name || String(user.id) },
    };
  }

  // Omeka : les clés personnelles de l'utilisateur, vérifiées auprès d'Omeka
  const identity = request.headers.get("X-Omeka-Key-Identity") || "";
  const credential = request.headers.get("X-Omeka-Key-Credential") || "";
  if (identity && credential) {
    const keys = { identity, credential };
    await checkOmekaKeys(keys);
    // Identifiant stable sans exposer la clé : début de l'empreinte SHA-256
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(identity)));
    const hash = [...digest.slice(0, 4)].map(b => b.toString(16).padStart(2, "0")).join("");
    const account = "omeka-" + hash;
    return { keys, user: { provider: "Omeka S", id: account, name: account } };
  }

  throw new HttpError(401, "Connexion requise.");
}


// =====================================================
// API OMEKA
// =====================================================

// Appel brut à l'API Omeka : renvoie le statut et les données, sans lever d'erreur.
// keys = null pour un appel anonyme.
async function omekaRaw(path, keys, params = {}) {
  const url = new URL(OMEKA_API + "/" + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  if (keys) {
    url.searchParams.set("key_identity", keys.identity);
    url.searchParams.set("key_credential", keys.credential);
  }
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  let data = null;
  try { data = await response.json(); } catch (_) { /* non JSON */ }
  return { ok: response.ok, status: response.status, data };
}

// Omeka S ne renvoie pas d'erreur quand les clés sont fausses : il répond comme
// à un visiteur anonyme. On vérifie donc les clés en lisant la liste des
// utilisateurs, qu'un visiteur anonyme ne peut pas voir.
let anonymousSeesUsers = null; // mis en cache pour la durée de vie du Worker

async function checkOmekaKeys(keys) {
  const withKeys = await omekaRaw("users", keys, { per_page: 1 });
  if (!withKeys.ok || !Array.isArray(withKeys.data) || withKeys.data.length === 0) {
    throw new HttpError(401, "Clés API Omeka invalides : vérifie key_identity et key_credential.");
  }
  if (anonymousSeesUsers === null) {
    const anonymous = await omekaRaw("users", null, { per_page: 1 });
    anonymousSeesUsers = anonymous.ok && Array.isArray(anonymous.data) && anonymous.data.length > 0;
  }
  if (anonymousSeesUsers) {
    // Omeka montre les utilisateurs à tout le monde : impossible de distinguer
    // de vraies clés de fausses. On refuse plutôt que d'ouvrir l'accès.
    throw new HttpError(401, "Impossible de vérifier les clés Omeka sur ce serveur : utilise CAS, GitHub ou Google.");
  }
}

async function omeka(method, path, keys, params = {}, body = null) {
  const url = new URL(OMEKA_API + "/" + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("key_identity", keys.identity);
  url.searchParams.set("key_credential", keys.credential);

  const init = { method, headers: { Accept: "application/json" } };
  if (body !== null) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  const response = await fetch(url, init);
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { /* non JSON */ }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new HttpError(401, "Clés API refusées par Omeka, ou droits insuffisants pour cette action.");
    }
    const detail = data && data.errors ? JSON.stringify(data.errors) : text.slice(0, 300);
    throw new HttpError(502, `Omeka a refusé la requête (HTTP ${response.status}). ${detail}`);
  }
  return data;
}

async function findOne(path, params, keys, what) {
  const rows = await omeka("GET", path, keys, params);
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new HttpError(502, `${what} est introuvable dans Omeka.`);
  }
  return rows[0];
}

function isHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch (_) { return false; }
}

// Prépare les champs de l'exercice 13 envoyés par la page
function normalizeEx13(input) {
  if ("ex13" in input) {
    const raw = String(input.ex13 ?? "");
    if (raw.length > EX13_MAX_LENGTH) throw new HttpError(400, "Évaluation Ex13 trop longue.");
    if (raw) {
      let parsed;
      try { parsed = JSON.parse(raw); } catch (_) { throw new HttpError(400, "Évaluation Ex13 illisible (JSON invalide)."); }
      const scores = parsed && parsed.scores;
      if (!scores || typeof scores !== "object") throw new HttpError(400, "Évaluation Ex13 : notes manquantes.");
      for (const [name, value] of Object.entries(scores)) {
        const n = Number(value);
        if (!Number.isInteger(n) || n < 1 || n > 5) {
          throw new HttpError(400, `Évaluation Ex13 : la note « ${name} » doit être un entier de 1 à 5.`);
        }
      }
    }
  }
  if (input.blanks && typeof input.blanks === "object") {
    for (const key of BLANK_KEYS) input[key] = input.blanks[key] ?? "";
  }
  return input;
}

// Une URL doit avoir une forme correcte ET exister vraiment.
// Le Worker la contacte (le navigateur ne peut pas le faire à cause du CORS).
function isWellFormedUrl(value) {
  if (/\s/.test(value)) return false;
  let u;
  try { u = new URL(value); } catch (_) { return false; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  const labels = u.hostname.split(".");
  if (labels.length < 2 || labels.some(l => !l)) return false;
  const tld = labels[labels.length - 1];
  return /^[a-z]{2,}$/i.test(tld) || /^xn--[a-z0-9-]+$/i.test(tld);
}

async function fetchWithTimeout(url, method, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      method,
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "ArtificialInquiries-Ex13/1.0 (verification de lien)", Accept: "text/html,*/*" },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function verifyUrl(value) {
  const v = String(value ?? "").trim();
  if (!v) return;
  if (!isWellFormedUrl(v)) {
    throw new HttpError(400, "URL invalide : écris une adresse complète, par exemple https://fr.wikipedia.org");
  }
  let response;
  try {
    response = await fetchWithTimeout(v, "HEAD", 6000);
    // Certains sites refusent HEAD : on réessaie avec GET
    if ([403, 405, 501].includes(response.status)) response = await fetchWithTimeout(v, "GET", 6000);
  } catch (_) {
    throw new HttpError(400, "URL introuvable : ce site ne répond pas. Vérifie l'adresse.");
  }
  // 401/403/429 : le site existe mais demande une connexion ou limite les robots
  if (response.status >= 400 && ![401, 403, 429].includes(response.status)) {
    throw new HttpError(400, `URL introuvable : la page répond « erreur ${response.status} ». Vérifie l'adresse.`);
  }
}

function setField(body, prop, key, value) {
  const v = String(value ?? "").trim();
  if (v === "") {
    body[prop.term] = [];
  } else if (key === "url") {
    if (!isHttpUrl(v)) throw new HttpError(400, "L'URL doit commencer par http:// ou https://.");
    body[prop.term] = [{ type: "uri", property_id: prop.id, "@id": v }];
  } else {
    body[prop.term] = [{ type: "literal", property_id: prop.id, "@value": v }];
  }
}

async function loadProperties(keys) {
  const props = {};
  for (const [key, term] of Object.entries(TERMS)) {
    props[key] = { term, id: await propertyId(term, keys) };
  }
  return props;
}

async function fetchOwnItem(id, classId, keys) {
  const item = await omeka("GET", "items/" + id, keys);
  if (!item || (item["o:resource_class"] && item["o:resource_class"]["o:id"]) !== classId) {
    throw new HttpError(400, "Cet élément n'est pas une œuvre exemplaire.");
  }
  return item;
}

// Seul le participant qui a créé un travail peut le modifier ou le supprimer
async function currentParticipantId(keys, user) {
  const ctx = await surveyContext(keys);
  const { participant } = await getOrCreateParticipant(keys, user, ctx);
  return { ctx, participant, participantId: participant["o:id"] };
}

function assertCreator(item, participantId) {
  const creators = linkedIds(item, "dcterms:creator");
  if (!creators.length) {
    throw new HttpError(403, "Ce travail a été créé avant le contrôle des droits : il n'a pas de créateur enregistré et ne peut plus être modifié ni supprimé.");
  }
  if (!creators.includes(participantId)) {
    throw new HttpError(403, "Seul le participant qui a créé ce travail peut le modifier ou le supprimer.");
  }
}

async function handleApi(request, env, headers) {
  const { keys, user } = await resolveAccess(request, env);

  const oeuvreClassId = await classId(CLASS_TERM, keys);

  // READ
  if (request.method === "GET") {
    const items = await omeka("GET", "items", keys, {
      resource_class_id: oeuvreClassId,
      per_page: 100,
      sort_by: "created",
      sort_order: "desc",
    });
    return reply({ success: true, message: "Connexion réussie.", items, data: { resource_class_id: oeuvreClassId } }, 200, headers);
  }

  let input;
  try { input = await request.json(); } catch (_) { throw new HttpError(400, "Données JSON invalides."); }
  if (!input || typeof input !== "object") throw new HttpError(400, "Données JSON invalides.");
  normalizeEx13(input);

  // DELETE
  if (request.method === "DELETE") {
    const id = Number.parseInt(input.id, 10);
    if (!id || id < 1) throw new HttpError(400, "Identifiant invalide.");
    const item = await fetchOwnItem(id, oeuvreClassId, keys);
    const { ctx, participantId } = await currentParticipantId(keys, user);
    assertCreator(item, participantId);
    // On supprime aussi les scores de critère de ce travail (pas les critères communs)
    for (const sc of await scoresOf(keys, ctx, id)) await omeka("DELETE", "items/" + sc["o:id"], keys);
    await omeka("DELETE", "items/" + id, keys);
    return reply({ success: true, message: "Travail supprimé." }, 200, headers);
  }

  const props = await loadProperties(keys);

  // CREATE
  if (request.method === "POST") {
    if (!String(input.title ?? "").trim()) throw new HttpError(400, "Le titre est obligatoire.");
    const body = { "o:resource_class": { "o:id": oeuvreClassId }, "o:is_public": true };
    if (TEMPLATE_LABEL) {
      const t = await findOne("resource_templates", { label: TEMPLATE_LABEL }, keys, `Le modèle « ${TEMPLATE_LABEL} »`);
      body["o:resource_template"] = { "o:id": t["o:id"] };
    }
    await verifyUrl(input.url);
    for (const key of Object.keys(TERMS)) setField(body, props[key], key, input[key]);
    // Le créateur du travail : le participant connecté (lien vers son item)
    const access = { keys, ...(await currentParticipantId(keys, user)) };
    const { ctx, participantId } = access;
    body["dcterms:creator"] = link(ctx.p["dcterms:creator"], participantId);
    let created = await omeka("POST", "items", keys, {}, body);
    // Ex13a : un item « Score de critère » par note, relié au critère commun
    const scores = await saveScores(keys, ctx, created["o:id"], input.scores);
    if (scores.length) {
      created["artinq:aPourEvaluation"] = scores.map(id => link(ctx.p["artinq:aPourEvaluation"], id)[0]);
      created = await omeka("PUT", "items/" + created["o:id"], keys, {}, created);
    }
    const passation = await recordPassation(access, input, created["o:id"]);
    return reply({ success: true, message: "Travail créé.", data: created, passation, scores }, 201, headers);
  }

  // UPDATE : on repart de l'élément complet pour ne rien effacer
  if (request.method === "PUT") {
    const id = Number.parseInt(input.id, 10);
    if (!id || id < 1) throw new HttpError(400, "Identifiant invalide.");
    const body = await fetchOwnItem(id, oeuvreClassId, keys);
    const access = { keys, ...(await currentParticipantId(keys, user)) };
    const { ctx, participantId } = access;
    assertCreator(body, participantId);
    if ("url" in input) await verifyUrl(input.url);
    for (const key of Object.keys(TERMS)) {
      if (key in input) setField(body, props[key], key, input[key]);
    }
    if (!body[TERMS.title] || body[TERMS.title].length === 0) {
      throw new HttpError(400, "Le titre est obligatoire.");
    }
    if (input.scores) {
      const scores = await saveScores(keys, ctx, id, input.scores);
      body["artinq:aPourEvaluation"] = scores.map(sid => link(ctx.p["artinq:aPourEvaluation"], sid)[0]);
    }
    const updated = await omeka("PUT", "items/" + id, keys, {}, body);
    const passation = await recordPassation(access, input, id);
    return reply({ success: true, message: "Travail modifié.", data: updated, passation }, 200, headers);
  }

  return reply({ success: false, message: "Méthode non autorisée." }, 405, headers);
}


// =====================================================
// ENQUÊTE : participant, enquêtes, exercices, passations
// Modèle commun : artinq:Participant, artinq:Enquete, artinq:Passation, artinq:Exercice
// =====================================================

const EXERCISE_TITLE = "Exercice 13";   // l'exercice de ce dépôt dans Omeka

const SURVEY_CLASSES = {
  participant: "artinq:Participant",
  enquete: "artinq:Enquete",
  passation: "artinq:Passation",
  exercice: "artinq:Exercice",
  critere: "artinq:Critere",
  score: "artinq:ScoreCritere",
};

const SURVEY_TERMS = [
  "dcterms:title", "dcterms:isPartOf", "dcterms:relation", "dcterms:creator",
  "foaf:account", "foaf:accountServiceHomepage",
  "artinq:hasParticipant", "artinq:porteSur", "artinq:realiseePar", "artinq:date",
  "artinq:titre", "artinq:description", "artinq:aPourCritere", "artinq:note", "artinq:aPourEvaluation",
];

// Les identifiants Omeka ne changent pas : on les garde en mémoire
const idCache = new Map();

// On charge d'un coup toutes les propriétés (ou classes) d'un vocabulaire :
// une seule requête au lieu d'une par terme. Cloudflare limite le nombre de
// requêtes qu'un Worker peut faire pour un seul appel.
async function loadVocabulary(kind, prefix, keys) {
  const flag = `loaded:${kind}:${prefix}`;
  if (idCache.has(flag)) return;
  const rows = await omeka("GET", kind, keys, { vocabulary_prefix: prefix, per_page: 1000 });
  for (const r of Array.isArray(rows) ? rows : []) {
    idCache.set((kind === "properties" ? "" : "class:") + r["o:term"], r["o:id"]);
  }
  idCache.set(flag, true);
}

async function propertyId(term, keys) {
  if (!idCache.has(term)) await loadVocabulary("properties", term.split(":")[0], keys);
  if (!idCache.has(term)) throw new HttpError(502, `La propriété ${term} est introuvable dans Omeka.`);
  return idCache.get(term);
}

async function classId(term, keys) {
  const k = "class:" + term;
  if (!idCache.has(k)) await loadVocabulary("resource_classes", term.split(":")[0], keys);
  if (!idCache.has(k)) throw new HttpError(502, `La classe ${term} est introuvable dans Omeka.`);
  return idCache.get(k);
}

async function surveyContext(keys) {
  const p = {};
  for (const term of SURVEY_TERMS) p[term] = await propertyId(term, keys);
  const c = {};
  for (const [k, term] of Object.entries(SURVEY_CLASSES)) c[k] = await classId(term, keys);
  return { p, c };
}

const lit = (pid, v) => [{ type: "literal", property_id: pid, "@value": String(v) }];
const link = (pid, id) => [{ type: "resource", property_id: pid, value_resource_id: Number(id) }];

function today() {
  return new Date().toISOString().slice(0, 10);              // 2026-11-30
}
function todayFr() {
  return today().split("-").reverse().join("-");             // 30-11-2026
}

// Recherche d'items par propriété (type "eq" : texte exact, "res" : lien vers un item)
async function searchItems(keys, classIdValue, filters = [], extra = {}) {
  const params = { resource_class_id: classIdValue, per_page: 100, ...extra };
  filters.forEach((f, i) => {
    params[`property[${i}][joiner]`] = "and";
    params[`property[${i}][property]`] = f.property;
    params[`property[${i}][type]`] = f.type;
    params[`property[${i}][text]`] = f.text;
  });
  const rows = await omeka("GET", "items", keys, params);
  return Array.isArray(rows) ? rows : [];
}

function linkedIds(item, term) {
  return (item[term] || []).map(v => v.value_resource_id).filter(Boolean);
}

function brief(item) {
  return { id: item["o:id"], title: item["o:title"] || "" };
}

// Récupère le participant de l'utilisateur connecté, ou le crée
async function getOrCreateParticipant(keys, user, ctx) {
  const found = await searchItems(keys, ctx.c.participant, [
    { property: ctx.p["foaf:account"], type: "eq", text: user.id },
    { property: ctx.p["foaf:accountServiceHomepage"], type: "eq", text: user.provider },
  ]);
  if (found.length) return { participant: found[0], created: false };

  const body = {
    "o:resource_class": { "o:id": ctx.c.participant },
    "o:is_public": true,
    "dcterms:title": lit(ctx.p["dcterms:title"], `${user.id} - ${user.provider}`),
    "foaf:account": lit(ctx.p["foaf:account"], user.id),
    "foaf:accountServiceHomepage": lit(ctx.p["foaf:accountServiceHomepage"], user.provider),
  };
  const participant = await omeka("POST", "items", keys, {}, body);
  return { participant, created: true };
}

async function listEnquetes(keys, participantId, ctx) {
  const rows = await searchItems(keys, ctx.c.enquete, [
    { property: ctx.p["artinq:hasParticipant"], type: "res", text: participantId },
  ], { sort_by: "created", sort_order: "desc" });
  return rows.map(e => ({ ...brief(e), created: e["o:created"] && e["o:created"]["@value"] }));
}

// Vérifie que l'enquête appartient bien au participant connecté
async function ownEnquete(keys, enqueteId, participantId, ctx) {
  const id = Number.parseInt(enqueteId, 10);
  if (!id || id < 1) throw new HttpError(400, "Enquête invalide.");
  const e = await omeka("GET", "items/" + id, keys);
  const isEnquete = e && e["o:resource_class"] && e["o:resource_class"]["o:id"] === ctx.c.enquete;
  if (!isEnquete || !linkedIds(e, "artinq:hasParticipant").includes(participantId)) {
    throw new HttpError(403, "Cette enquête n'est pas la tienne.");
  }
  return e;
}

async function findExercise(keys, ctx) {
  const k = "exercise:" + EXERCISE_TITLE;
  if (!idCache.has(k)) {
    // On compare les titres sans espaces ni retours à la ligne autour
    // (dans Omeka, le titre peut contenir un retour à la ligne invisible)
    const clean = v => String(v || "").replace(/\s+/g, " ").trim().toLowerCase();
    const rows = await searchItems(keys, ctx.c.exercice, [], { per_page: 200 });
    const found = rows.find(e => clean(e["o:title"]) === clean(EXERCISE_TITLE));
    if (!found) throw new HttpError(502, `${EXERCISE_TITLE} est introuvable dans Omeka.`);
    idCache.set(k, found["o:id"]);
  }
  return idCache.get(k);
}

// Valeurs d'une propriété, par langue : { en: "...", fr: "..." }
function byLanguage(item, term) {
  const out = {};
  for (const v of item[term] || []) {
    if (v["@value"]) out[v["@language"] || "und"] = v["@value"];
  }
  return out;
}

async function listExercises(keys, enqueteId, ctx) {
  const exerciseId = await findExercise(keys, ctx);
  const exercises = await searchItems(keys, ctx.c.exercice, [], { sort_by: "id", sort_order: "asc" });
  const done = new Map();
  if (enqueteId) {
    const passations = await searchItems(keys, ctx.c.passation, [
      { property: ctx.p["dcterms:isPartOf"], type: "res", text: enqueteId },
    ]);
    for (const pa of passations) {
      for (const exId of linkedIds(pa, "artinq:porteSur")) {
        done.set(exId, { id: pa["o:id"], title: pa["o:title"], date: (pa["artinq:date"] || [{}])[0]["@value"] || "" });
      }
    }
  }
  const mine = exercises.find(e => e["o:id"] === exerciseId);
  const related = new Set(mine ? linkedIds(mine, "dcterms:relation") : []);
  for (const e of exercises) {
    if (linkedIds(e, "dcterms:relation").includes(exerciseId)) related.add(e["o:id"]);
  }
  return exercises.map(e => ({
    id: e["o:id"],
    title: String(e["o:title"] || "").trim(),
    numero: ((e["artinq:numero"] || [{}])[0]["@value"]) || String(e["o:title"] || "").trim().replace(/^Exercice\s*/i, ""),
    titre: byLanguage(e, "artinq:titre"),
    bloc: byLanguage(e, "artinq:bloc"),
    url: ((e["artinq:aPourExemple"] || [{}])[0]["@id"]) || "",
    source: ((e["dcterms:source"] || [{}])[0]["@id"]) || "",
    editor: ((e["bibo:editor"] || [{}])[0]["@value"]) || "",
    current: e["o:id"] === exerciseId,
    related: related.has(e["o:id"]),
    done: done.get(e["o:id"]) || null,
  }));
}

// Enregistre la passation de l'exercice 13 dans l'enquête en cours
async function recordPassation(access, input, oeuvreId) {
  if (!input.enquete) return null;
  const { keys, ctx, participant } = access;
  const participantId = participant["o:id"];
  const enquete = await ownEnquete(keys, input.enquete, participantId, ctx);
  const exerciseId = await findExercise(keys, ctx);

  const existing = (await searchItems(keys, ctx.c.passation, [
    { property: ctx.p["dcterms:isPartOf"], type: "res", text: enquete["o:id"] },
    { property: ctx.p["artinq:porteSur"], type: "res", text: exerciseId },
  ]))[0];

  if (existing) {
    // Ajoute le lien vers le travail s'il manque, sans effacer le reste
    if (!linkedIds(existing, "dcterms:relation").includes(Number(oeuvreId))) {
      existing["dcterms:relation"] = [...(existing["dcterms:relation"] || []),
        ...link(ctx.p["dcterms:relation"], oeuvreId)];
      await omeka("PUT", "items/" + existing["o:id"], keys, {}, existing);
    }
    return brief(existing);
  }

  const title = `Passation – ${EXERCISE_TITLE} – ${participant["o:title"]} – ${today()}`;
  const body = {
    "o:resource_class": { "o:id": ctx.c.passation },
    "o:is_public": true,
    "dcterms:title": lit(ctx.p["dcterms:title"], title),
    "artinq:porteSur": link(ctx.p["artinq:porteSur"], exerciseId),
    "artinq:realiseePar": link(ctx.p["artinq:realiseePar"], participantId),
    "dcterms:isPartOf": link(ctx.p["dcterms:isPartOf"], enquete["o:id"]),
    "artinq:date": lit(ctx.p["artinq:date"], today()),
    "dcterms:relation": link(ctx.p["dcterms:relation"], oeuvreId),
  };
  return brief(await omeka("POST", "items", keys, {}, body));
}

// =====================================================
// EX13A : CRITÈRES COMMUNS ET SCORES DE CRITÈRE
// Les 8 critères sont des items artinq:Critere partagés par tous les exercices.
// S'ils n'existent pas encore dans Omeka, le Worker les crée (une seule fois).
// Chaque note devient un item artinq:ScoreCritere :
//   artinq:aPourCritere → le critère   artinq:note → 1 à 5
//   dcterms:isPartOf → le travail       artinq:porteSur → l'exercice 13
// et le travail pointe vers ses scores par artinq:aPourEvaluation.
// =====================================================

const CRITERIA = [
  { key: "frequency", en: "Frequency", fr: "Fréquence",
    qEn: "How often is this type of text produced or encountered in your profession? (1: exceptionally, 5: routinely)",
    qFr: "À quelle fréquence ce type de texte est-il produit ou rencontré dans votre profession ? (1 : exceptionnellement, 5 : de façon routinière)" },
  { key: "professionalStakes", en: "Professional Stakes", fr: "Enjeux professionnels",
    qEn: "How significant are the consequences of success or failure of this type of text for your professional reputation? (1: low impact, 5: critical)",
    qFr: "Quelle est l'importance des conséquences d'une réussite ou d'un échec de ce type de texte pour votre réputation professionnelle ? (1 : impact faible, 5 : critique)" },
  { key: "expertiseRequired", en: "Expertise Required", fr: "Expertise requise",
    qEn: "Does the exemplary work require specialised knowledge or skills? (1: basic knowledge, 5: high level of specialisation)",
    qFr: "Le travail exemplaire demande-t-il des connaissances ou des compétences spécialisées ? (1 : connaissances de base, 5 : haut niveau de spécialisation)" },
  { key: "effortResources", en: "Effort and Resources", fr: "Effort et ressources",
    qEn: "How resource-intensive is the production of this type of text (time, effort, tools)? (1: minimal effort, 5: significant investment)",
    qFr: "Quelles ressources la production de ce type de texte demande-t-elle (temps, effort, outils) ? (1 : effort minimal, 5 : investissement important)" },
  { key: "collaboration", en: "Collaboration", fr: "Collaboration",
    qEn: "How collaborative is the writing of such a text? (1: independent, 5: highly collaborative)",
    qFr: "À quel point l'écriture d'un tel texte est-elle collaborative ? (1 : individuelle, 5 : très collaborative)" },
  { key: "errorTolerance", en: "Error Tolerance", fr: "Tolérance à l'erreur",
    qEn: "How critical is it for this type of document to be perfect, meaning no errors? (1: tolerates errors, 5: no room for error)",
    qFr: "À quel point est-il essentiel que ce type de document soit parfait, c'est-à-dire sans erreur ? (1 : tolère les erreurs, 5 : aucune marge d'erreur)" },
  { key: "standardisation", en: "Standardisation", fr: "Standardisation",
    qEn: "How standardised is this type of text? (1: highly context-dependent, 5: highly standardised)",
    qFr: "À quel point ce type de texte est-il standardisé ? (1 : très dépendant du contexte, 5 : très standardisé)" },
  { key: "professionalPride", en: "Professional Pride", fr: "Fierté professionnelle",
    qEn: "How much does this type of document contribute to a sense of professional accomplishment? (1: low level of pride, 5: high level of pride)",
    qFr: "Dans quelle mesure ce type de document contribue-t-il à un sentiment d'accomplissement professionnel ? (1 : faible fierté, 5 : grande fierté)" },
];

const cleanTitle = v => String(v || "").replace(/\s+/g, " ").trim().toLowerCase();

const langLit = (pid, v, language) => ({ type: "literal", property_id: pid, "@value": v, "@language": language });

// Renvoie { frequency: idOmeka, ... } en créant les critères qui manquent
async function ensureCriteria(keys, ctx) {
  const k = "criteria:ids";
  if (idCache.has(k)) return idCache.get(k);
  const existing = await searchItems(keys, ctx.c.critere, [], { per_page: 500, sort_by: "id", sort_order: "asc" });
  const byTitle = new Map();
  for (const it of existing) {
    const t = cleanTitle(it["o:title"]);
    if (!byTitle.has(t)) byTitle.set(t, it["o:id"]);       // le plus ancien gagne en cas de doublon
  }
  const exerciseId = await findExercise(keys, ctx);
  const ids = {};
  for (const c of CRITERIA) {
    let id = byTitle.get(cleanTitle(c.en));
    if (!id) {
      const body = {
        "o:resource_class": { "o:id": ctx.c.critere },
        "o:is_public": true,
        "dcterms:title": lit(ctx.p["dcterms:title"], c.en),
        "artinq:titre": [langLit(ctx.p["artinq:titre"], c.en, "en"), langLit(ctx.p["artinq:titre"], c.fr, "fr")],
        "artinq:description": [langLit(ctx.p["artinq:description"], c.qEn, "en"), langLit(ctx.p["artinq:description"], c.qFr, "fr")],
        "artinq:porteSur": link(ctx.p["artinq:porteSur"], exerciseId),
      };
      id = (await omeka("POST", "items", keys, {}, body))["o:id"];
    }
    ids[c.key] = id;
  }
  idCache.set(k, ids);
  return ids;
}

async function scoresOf(keys, ctx, oeuvreId) {
  return searchItems(keys, ctx.c.score, [
    { property: ctx.p["dcterms:isPartOf"], type: "res", text: oeuvreId },
  ]);
}

// Crée ou met à jour les 8 scores d'un travail ; renvoie leurs identifiants
async function saveScores(keys, ctx, oeuvreId, scores) {
  if (!scores || typeof scores !== "object") return [];
  const criteria = await ensureCriteria(keys, ctx);
  const exerciseId = await findExercise(keys, ctx);
  const existing = new Map();
  for (const sc of await scoresOf(keys, ctx, oeuvreId)) {
    const critId = linkedIds(sc, "artinq:aPourCritere")[0];
    if (critId && !existing.has(critId)) existing.set(critId, sc);
  }
  const ids = [];
  for (const c of CRITERIA) {
    const value = Number(scores[c.key]);
    if (!Number.isInteger(value) || value < 1 || value > 5) continue;
    const critId = criteria[c.key];
    const body = existing.get(critId) || {
      "o:resource_class": { "o:id": ctx.c.score },
      "o:is_public": true,
    };
    body["dcterms:title"] = lit(ctx.p["dcterms:title"], `Score – ${c.en} – travail #${oeuvreId}`);
    body["artinq:aPourCritere"] = link(ctx.p["artinq:aPourCritere"], critId);
    body["artinq:note"] = lit(ctx.p["artinq:note"], value);
    body["dcterms:isPartOf"] = link(ctx.p["dcterms:isPartOf"], oeuvreId);
    body["artinq:porteSur"] = link(ctx.p["artinq:porteSur"], exerciseId);
    body["artinq:date"] = lit(ctx.p["artinq:date"], today());
    const saved = body["o:id"]
      ? await omeka("PUT", "items/" + body["o:id"], keys, {}, body)
      : await omeka("POST", "items", keys, {}, body);
    ids.push(saved["o:id"]);
  }
  return ids;
}

// =====================================================
// LISTE COMMUNE POUR L'AUTOCOMPLÉTION
// Les domaines professionnels déjà utilisés dans tout l'Omeka, tous exercices
// confondus (propriété commune artinq:domaineProfessionnel).
// =====================================================

async function commonLists(keys) {
  const pid = await propertyId("artinq:domaineProfessionnel", keys);
  const rows = await omeka("GET", "items", keys, {
    "property[0][property]": pid, "property[0][type]": "ex", per_page: 1000,
  });
  const seen = new Map();
  for (const it of Array.isArray(rows) ? rows : []) {
    for (const v of it["artinq:domaineProfessionnel"] || []) {
      const text = String(v["@value"] || v["o:label"] || v.display_title || "").replace(/\s+/g, " ").trim();
      if (text && !seen.has(text.toLowerCase())) seen.set(text.toLowerCase(), text);
    }
  }
  const domaines = [...seen.values()].sort((a, b) => a.localeCompare(b, "fr"));
  return { domaines };
}

async function handleSurvey(request, env, headers, url) {
  const { keys, user } = await resolveAccess(request, env);
  const ctx = await surveyContext(keys);
  const { participant, created } = await getOrCreateParticipant(keys, user, ctx);
  const participantId = participant["o:id"];
  const path = url.pathname.replace(/\/+$/, "");

  // Participant + ses enquêtes
  if (path === "/session" && request.method === "GET") {
    const enquetes = await listEnquetes(keys, participantId, ctx);
    return reply({ success: true, participant: { ...brief(participant), created, provider: user.provider, name: user.name }, enquetes }, 200, headers);
  }

  // Créer une enquête
  if (path === "/enquetes" && request.method === "POST") {
    let input = {};
    try { input = await request.json(); } catch (_) { /* titre par défaut */ }
    const title = String(input.title || "").trim().slice(0, 200)
      || `Enquête faite par ${user.name} le ${todayFr()}`;
    const body = {
      "o:resource_class": { "o:id": ctx.c.enquete },
      "o:is_public": true,
      "dcterms:title": lit(ctx.p["dcterms:title"], title),
      "artinq:hasParticipant": link(ctx.p["artinq:hasParticipant"], participantId),
      "artinq:date": lit(ctx.p["artinq:date"], today()),
    };
    const enquete = await omeka("POST", "items", keys, {}, body);
    return reply({ success: true, enquete: brief(enquete) }, 201, headers);
  }

  // Listes communes pour l'autocomplétion
  if (path === "/listes" && request.method === "GET") {
    return reply({ success: true, ...(await commonLists(keys)) }, 200, headers);
  }

  // Exercices faits / à faire dans une enquête
  if (path === "/exercices" && request.method === "GET") {
    const enqueteId = url.searchParams.get("enquete");
    if (enqueteId) await ownEnquete(keys, enqueteId, participantId, ctx);
    const exercises = await listExercises(keys, enqueteId ? Number(enqueteId) : null, ctx);
    return reply({ success: true, exercises }, 200, headers);
  }

  return reply({ success: false, message: "Adresse inconnue." }, 404, headers);
}


// =====================================================
// POINT D'ENTRÉE
// =====================================================

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Connexions : le navigateur est redirigé, pas d'appel fetch
    if (url.pathname.startsWith("/auth/")) {
      try {
        return await handleAuth(request, env, url);
      } catch (error) {
        return backWithError(error.message || "Erreur de connexion.");
      }
    }

    // API
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (origin && !ALLOWED_ORIGINS.includes(origin)) {
      return reply({ success: false, message: "Origine non autorisée." }, 403, headers);
    }

    try {
      if (["/session", "/enquetes", "/exercices", "/listes"].includes(url.pathname.replace(/\/+$/, ""))) {
        return await handleSurvey(request, env, headers, url);
      }
      return await handleApi(request, env, headers);
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      return reply({ success: false, message: error.message || "Erreur inattendue." }, status, headers);
    }
  },
};
