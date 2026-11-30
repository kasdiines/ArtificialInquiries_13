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
    return finishLogin({ provider: "Google", id: g.email, name: g.name || g.email }, env);
  }

  throw new HttpError(404, "Adresse de connexion inconnue.");
}


// =====================================================
// QUI EST CONNECTÉ ? → clés à utiliser pour Omeka
// =====================================================

async function resolveKeys(request, env) {
  // CAS, GitHub ou Google : session signée + clé de service
  const auth = request.headers.get("Authorization") || "";
  if (auth.startsWith("Bearer ")) {
    const user = await readToken(auth.slice(7), env);
    if (!user) throw new HttpError(401, "Session expirée ou invalide : reconnecte-toi.");
    if (!env.OMEKA_KEY_IDENTITY || !env.OMEKA_KEY_CREDENTIAL) {
      throw new HttpError(500, "Clé de service Omeka absente du Worker.");
    }
    return { identity: env.OMEKA_KEY_IDENTITY, credential: env.OMEKA_KEY_CREDENTIAL };
  }

  // Omeka : les clés personnelles de l'utilisateur, vérifiées auprès d'Omeka
  const identity = request.headers.get("X-Omeka-Key-Identity") || "";
  const credential = request.headers.get("X-Omeka-Key-Credential") || "";
  if (identity && credential) {
    const keys = { identity, credential };
    await checkOmekaKeys(keys);
    return keys;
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
    const p = await findOne("properties", { term }, keys, `La propriété ${term}`);
    props[key] = { term, id: p["o:id"] };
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

async function handleApi(request, env, headers) {
  const keys = await resolveKeys(request, env);

  const cls = await findOne("resource_classes", { term: CLASS_TERM }, keys, `La classe ${CLASS_TERM}`);
  const classId = cls["o:id"];

  // READ
  if (request.method === "GET") {
    const items = await omeka("GET", "items", keys, {
      resource_class_id: classId,
      per_page: 100,
      sort_by: "created",
      sort_order: "desc",
    });
    return reply({ success: true, message: "Connexion réussie.", items, data: { resource_class_id: classId } }, 200, headers);
  }

  let input;
  try { input = await request.json(); } catch (_) { throw new HttpError(400, "Données JSON invalides."); }
  if (!input || typeof input !== "object") throw new HttpError(400, "Données JSON invalides.");
  normalizeEx13(input);

  // DELETE
  if (request.method === "DELETE") {
    const id = Number.parseInt(input.id, 10);
    if (!id || id < 1) throw new HttpError(400, "Identifiant invalide.");
    await fetchOwnItem(id, classId, keys);
    await omeka("DELETE", "items/" + id, keys);
    return reply({ success: true, message: "Travail supprimé." }, 200, headers);
  }

  const props = await loadProperties(keys);

  // CREATE
  if (request.method === "POST") {
    if (!String(input.title ?? "").trim()) throw new HttpError(400, "Le titre est obligatoire.");
    const body = { "o:resource_class": { "o:id": classId }, "o:is_public": true };
    if (TEMPLATE_LABEL) {
      const t = await findOne("resource_templates", { label: TEMPLATE_LABEL }, keys, `Le modèle « ${TEMPLATE_LABEL} »`);
      body["o:resource_template"] = { "o:id": t["o:id"] };
    }
    for (const key of Object.keys(TERMS)) setField(body, props[key], key, input[key]);
    const created = await omeka("POST", "items", keys, {}, body);
    return reply({ success: true, message: "Travail créé.", data: created }, 201, headers);
  }

  // UPDATE : on repart de l'élément complet pour ne rien effacer
  if (request.method === "PUT") {
    const id = Number.parseInt(input.id, 10);
    if (!id || id < 1) throw new HttpError(400, "Identifiant invalide.");
    const body = await fetchOwnItem(id, classId, keys);
    for (const key of Object.keys(TERMS)) {
      if (key in input) setField(body, props[key], key, input[key]);
    }
    if (!body[TERMS.title] || body[TERMS.title].length === 0) {
      throw new HttpError(400, "Le titre est obligatoire.");
    }
    const updated = await omeka("PUT", "items/" + id, keys, {}, body);
    return reply({ success: true, message: "Travail modifié.", data: updated }, 200, headers);
  }

  return reply({ success: false, message: "Méthode non autorisée." }, 405, headers);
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
      return await handleApi(request, env, headers);
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      return reply({ success: false, message: error.message || "Erreur inattendue." }, status, headers);
    }
  },
};
