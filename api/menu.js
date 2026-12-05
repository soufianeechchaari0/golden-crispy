// Menu en ligne : lecture publique + publication par l'admin (synchronisation immédiate)
import { list } from "@vercel/blob";
import { ROOT, userOf, needAuth, readJson, putJson, verOf, diffMenu, addAudit } from "./_lib.js";

const FILE = ROOT + "menu.json";
const current = async () => (await list({ prefix: FILE, limit: 1 })).blobs[0] || null;

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const b = await current();
      // ?v=1 : seulement la version (très léger, partagé par le cache CDN 3 s) -> sert au rafraîchissement en direct
      if (req.query && req.query.v) {
        res.setHeader("Cache-Control", "public, s-maxage=3, stale-while-revalidate=6");
        return res.status(200).json({ version: verOf(b) });
      }
      res.setHeader("Cache-Control", "no-store");
      if (!b) return res.status(404).json({ empty: true, version: "" });
      const d = await readJson(b);
      const out = { cfg: d.cfg || {}, menu: d.menu || [], version: verOf(b) };
      if (userOf(req)) { out.updatedBy = d.updatedBy || ""; out.updatedAt = d.updatedAt || ""; }   // visible seulement pour l'admin
      return res.status(200).json(out);
    }

    if (req.method === "PUT" || req.method === "POST") {
      res.setHeader("Cache-Control", "no-store");
      const user = needAuth(req, res);
      if (!user) return;
      let b = req.body;
      if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
      if (!b || !Array.isArray(b.menu) || !b.menu.length) return res.status(400).json({ error: "Données invalides." });

      const cur = await current();
      let before = null;
      if (cur) { try { before = await readJson(cur); } catch (e) { before = null; } }
      // un autre admin a publié entre-temps ?
      if (cur && !b.force && String(b.baseVersion || "") !== verOf(cur)) {
        return res.status(409).json({ error: "conflict", by: (before && before.updatedBy) || "", at: (before && before.updatedAt) || "" });
      }

      const data = { cfg: b.cfg || {}, menu: b.menu, updatedBy: user, updatedAt: new Date().toISOString() };
      const changes = diffMenu(before, data);
      await putJson(FILE, data, true);
      const now = await current();
      if (changes.length) {
        await addAudit({ by: user, type: "menu", summary: changes.length === 1 ? changes[0] : changes.length + " modifications du menu", details: changes.slice(0, 100) });
      }
      return res.status(200).json({ ok: true, version: verOf(now), changes: changes.length });
    }

    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Méthode non autorisée." });
  } catch (e) {
    return res.status(500).json({ error: "Stockage non configuré : sur Vercel, onglet Storage, créez un Blob store et reliez-le au projet." });
  }
}
