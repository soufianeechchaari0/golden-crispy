// Utilitaires partagés (le préfixe "_" empêche Vercel d'en faire une route publique)
import { put, list } from "@vercel/blob";
import { createHmac, createHash, timingSafeEqual } from "node:crypto";

export const ROOT = "golden-crispy/";
export const TZ = "Africa/Casablanca";
export const STATUSES = ["new", "preparing", "ready", "delivering", "delivered", "failed", "done", "cancelled"];
export const STATUS_FR = { new: "Nouvelle", preparing: "En préparation", ready: "Prête", delivering: "En livraison", delivered: "Livrée", failed: "Non livrée", done: "Terminée", cancelled: "Annulée" };

/* ---------- dates ---------- */
export function dayOf(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/* ---------- comptes & sessions ---------- */
// ADMIN_USER + ADMIN_PASSWORD (compte principal) et/ou ADMIN_USERS = {"nom":"motdepasse", ...} (plusieurs comptes)
export function users() {
  const out = {};
  try {
    if (process.env.ADMIN_USERS) {
      const o = JSON.parse(process.env.ADMIN_USERS);
      Object.keys(o).forEach((k) => { out[String(k).trim().toLowerCase()] = String(o[k]); });
    }
  } catch (e) { /* ADMIN_USERS invalide : ignoré */ }
  if (process.env.ADMIN_PASSWORD) out[String(process.env.ADMIN_USER || "admin").trim().toLowerCase()] = process.env.ADMIN_PASSWORD;
  return out;
}
const hm = (s) => createHmac("sha256", "gc-cmp").update(String(s)).digest();
export const same = (a, b) => timingSafeEqual(hm(a), hm(b));
const secret = () => process.env.SESSION_SECRET || createHash("sha256").update(JSON.stringify(users()) + "|gc-session").digest("hex");
const b64u = (b) => Buffer.from(b).toString("base64url");
const mac = (s) => createHmac("sha256", secret()).update(s).digest("base64url");
const SESSION_MS = 12 * 3600 * 1000;

export function signToken(u) {
  const p = b64u(JSON.stringify({ u, exp: Date.now() + SESSION_MS }));
  return { token: p + "." + mac(p), exp: Date.now() + SESSION_MS };
}
export function userOf(req) {
  const h = String(req.headers["authorization"] || "");
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const i = t.indexOf(".");
  if (i < 1) return null;
  const p = t.slice(0, i), s = t.slice(i + 1);
  if (!same(s, mac(p))) return null;
  try {
    const d = JSON.parse(Buffer.from(p, "base64url").toString());
    if (!d || !d.u || !(d.exp > Date.now())) return null;
    return users()[d.u] !== undefined ? d.u : null;   // compte supprimé => session invalide
  } catch (e) { return null; }
}
export function needAuth(req, res) {
  const u = userOf(req);
  if (!u) { res.status(401).json({ error: "Session expirée ou non connecté." }); return null; }
  return u;
}

/* ---------- Vercel Blob ---------- */
export async function listAll(prefix) {
  let cursor, out = [];
  do {
    const r = await list({ prefix, limit: 1000, cursor });
    out = out.concat(r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor && out.length < 5000);
  return out;
}
export async function readJson(blob) {
  const r = await fetch(blob.url + (blob.url.indexOf("?") > -1 ? "&" : "?") + "t=" + Date.now(), { cache: "no-store" });
  if (!r.ok) throw new Error("read " + r.status);
  return r.json();
}
export const verOf = (b) => (b ? String(Date.parse(b.uploadedAt) || 0) + "-" + (b.size || 0) : "");
export const putJson = (path, data, over) =>
  put(path, JSON.stringify(data), over
    ? { access: "public", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 }
    : { access: "public", contentType: "application/json", addRandomSuffix: true });

/* ---------- journal d'audit (qui a fait quoi, quand) ---------- */
const AUDIT = ROOT + "audit";
async function auditBlob() {
  const r = await list({ prefix: AUDIT, limit: 1 });
  return r.blobs[0] || null;
}
export async function readAudit() {
  try { const b = await auditBlob(); return b ? (await readJson(b)).entries || [] : []; } catch (e) { return []; }
}
export async function addAudit(entry) {
  try {
    const b = await auditBlob();
    let entries = [];
    if (b) { try { entries = (await readJson(b)).entries || []; } catch (e) { entries = []; } }
    entries.unshift(Object.assign({ t: new Date().toISOString() }, entry));
    entries = entries.slice(0, 3000);
    if (b) await putJson(b.pathname, { entries }, true);
    else await put(AUDIT + ".json", JSON.stringify({ entries }), { access: "public", contentType: "application/json", addRandomSuffix: true });
  } catch (e) { /* le journal ne doit jamais bloquer l'action elle-même */ }
}

/* ---------- différences de menu (pour le journal) ---------- */
const LABELS = { whatsapp: "WhatsApp", phoneDisplay: "Téléphone", address: "Adresse", hours: "Horaires", mapUrl: "Lien Google Maps", instagram: "Instagram" };
const flat = (menu) => { const m = {}; (menu || []).forEach((c) => (c.items || []).forEach((it) => { m[it.id] = Object.assign({}, it, { cat: c.name }); })); return m; };
const byId = (menu) => { const m = {}; (menu || []).forEach((c) => { m[c.id] = c; }); return m; };
const money = (n) => String(Number(n) || 0).replace(".", ",") + " DH";

export function diffMenu(a, b) {
  const L = [];
  if (!a) {
    const n = (b.menu || []).reduce((s, c) => s + (c.items || []).length, 0);
    return ["Première publication du menu (" + (b.menu || []).length + " catégories, " + n + " articles)"];
  }
  Object.keys(LABELS).forEach((k) => {
    const x = (a.cfg || {})[k] || "", y = (b.cfg || {})[k] || "";
    if (x !== y) L.push(LABELS[k] + " : « " + x + " » → « " + y + " »");
  });
  const ca = byId(a.menu), cb = byId(b.menu);
  Object.keys(cb).forEach((id) => {
    if (!ca[id]) L.push("Catégorie ajoutée : " + cb[id].name);
    else {
      if (ca[id].name !== cb[id].name) L.push("Catégorie renommée : " + ca[id].name + " → " + cb[id].name);
      if ((ca[id].img || "") !== (cb[id].img || "")) L.push("Photo de la catégorie « " + cb[id].name + " » modifiée");
    }
  });
  Object.keys(ca).forEach((id) => { if (!cb[id]) L.push("Catégorie supprimée : " + ca[id].name); });
  const fa = flat(a.menu), fb = flat(b.menu);
  Object.keys(fb).forEach((id) => {
    const n = fb[id], o = fa[id];
    if (!o) { L.push("Article ajouté : " + n.name + " (" + money(n.price) + ") dans " + n.cat); return; }
    if (o.name !== n.name) L.push("Article renommé : " + o.name + " → " + n.name);
    if (Number(o.price) !== Number(n.price)) L.push("Prix « " + n.name + " » : " + money(o.price) + " → " + money(n.price));
    if (!!o.soldOut !== !!n.soldOut) L.push("« " + n.name + " » " + (n.soldOut ? "marqué épuisé" : "de nouveau disponible"));
    if ((o.img || "") !== (n.img || "")) L.push("Photo de « " + n.name + " » modifiée");
  });
  Object.keys(fa).forEach((id) => { if (!fb[id]) L.push("Article supprimé : " + fa[id].name + " (" + fa[id].cat + ")"); });
  return L;
}
