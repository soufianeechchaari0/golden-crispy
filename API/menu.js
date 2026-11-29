// Synchronisation admin -> menu digital (Vercel Functions + Vercel Blob)
import { put, list } from "@vercel/blob";
import { timingSafeEqual } from "node:crypto";

const FILE = "golden-crispy/menu.json";

function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const { blobs } = await list({ prefix: FILE, limit: 1 });
      if (!blobs.length) return res.status(404).json({ empty: true });
      const r = await fetch(blobs[0].url + "?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) return res.status(502).json({ error: "Lecture impossible." });
      return res.status(200).json(await r.json());
    }
    if (req.method === "PUT" || req.method === "POST") {
      const pw = process.env.ADMIN_PASSWORD;
      if (!pw) return res.status(503).json({ error: "ADMIN_PASSWORD n'est pas configuré sur Vercel." });
      if (!same(req.headers["x-admin-password"] || "", pw)) return res.status(401).json({ error: "Mot de passe incorrect." });
      let b = req.body;
      if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
      if (!b || !Array.isArray(b.menu) || !b.menu.length) return res.status(400).json({ error: "Données invalides." });
      await put(FILE, JSON.stringify({ cfg: b.cfg || {}, menu: b.menu }), {
        access: "public", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true
      });
      return res.status(200).json({ ok: true });
    }
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Méthode non autorisée." });
  } catch (e) {
    return res.status(500).json({ error: "Stockage non configuré : sur Vercel, onglet Storage, créez un Blob store et reliez-le au projet." });
  }
}
