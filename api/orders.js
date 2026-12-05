// Commandes : enregistrement public (client) + suivi par l'admin (statuts, historique)
import { list } from "@vercel/blob";
import { ROOT, STATUSES, STATUS_FR, dayOf, needAuth, listAll, readJson, putJson, addAudit } from "./_lib.js";

const MODES = ["table", "emporter", "livraison"];
const ID_RE = /^GC-[A-Z0-9]{6}$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    /* ---- Client : enregistre une commande ---- */
    if (req.method === "POST") {
      let b = req.body;
      if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
      if (!b || !ID_RE.test(String(b.id || "")) || MODES.indexOf(b.mode) < 0 || !Array.isArray(b.lines) || !b.lines.length || b.lines.length > 60)
        return res.status(400).json({ error: "Commande invalide." });
      const lines = b.lines.map((l) => ({
        id: str(l.id, 80), name: str(l.name, 120),
        price: Math.min(100000, Math.max(0, Number(l.price) || 0)),
        qty: Math.min(99, Math.max(1, Math.floor(Number(l.qty) || 1)))
      }));
      const total = Math.round(lines.reduce((s, l) => s + l.price * l.qty, 0) * 100) / 100;
      const day = dayOf();
      const exists = (await list({ prefix: ROOT + "orders/" + day + "/" + b.id, limit: 1 })).blobs.length;
      if (exists) return res.status(200).json({ ok: true, id: b.id, dup: true });
      const now = new Date().toISOString();
      const order = {
        id: b.id, day, createdAt: now, mode: b.mode,
        table: str(b.table, 6), name: str(b.name, 80), phone: str(b.phone, 30), addr: str(b.addr, 200), note: str(b.note, 300),
        lines, total, status: "new", history: [{ t: now, action: "created", by: "client" }]
      };
      await putJson(ROOT + "orders/" + day + "/" + b.id + ".json", order, false);
      return res.status(201).json({ ok: true, id: b.id });
    }

    /* ---- Admin : liste des commandes d'un jour ---- */
    if (req.method === "GET") {
      const user = needAuth(req, res);
      if (!user) return;
      const date = String((req.query && req.query.date) || dayOf());
      if (!DAY_RE.test(date)) return res.status(400).json({ error: "Date invalide." });
      const since = Number((req.query && req.query.since) || 0) || 0;
      const blobs = await listAll(ROOT + "orders/" + date + "/");
      let cursor = since;
      blobs.forEach((b) => { cursor = Math.max(cursor, Date.parse(b.uploadedAt) || 0); });
      const pick = blobs.filter((b) => (Date.parse(b.uploadedAt) || 0) >= since);
      const orders = (await Promise.all(pick.map((b) => readJson(b).catch(() => null)))).filter(Boolean);
      return res.status(200).json({ orders, cursor, date });
    }

    /* ---- Admin : change le statut (tout est tracé) ---- */
    if (req.method === "PATCH" || req.method === "PUT") {
      const user = needAuth(req, res);
      if (!user) return;
      let b = req.body;
      if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
      if (!b || !ID_RE.test(String(b.id || "")) || !DAY_RE.test(String(b.day || "")) || STATUSES.indexOf(b.status) < 0)
        return res.status(400).json({ error: "Requête invalide." });
      const found = (await list({ prefix: ROOT + "orders/" + b.day + "/" + b.id, limit: 1 })).blobs[0];
      if (!found) return res.status(404).json({ error: "Commande introuvable." });
      const o = await readJson(found);
      if (o.status === b.status) return res.status(200).json({ ok: true, order: o });
      const from = o.status, reason = str(b.reason, 200);
      o.status = b.status;
      o.updatedAt = new Date().toISOString();
      o.history = (o.history || []).concat([{ t: o.updatedAt, action: "status", from, to: b.status, by: user, reason }]);
      await putJson(found.pathname, o, true);
      await addAudit({
        by: user, type: "order", ref: o.id,
        summary: "Commande " + o.id + " : " + STATUS_FR[from] + " → " + STATUS_FR[b.status] + (reason ? " (" + reason + ")" : "")
      });
      return res.status(200).json({ ok: true, order: o });
    }

    res.setHeader("Allow", "GET, POST, PATCH");
    return res.status(405).json({ error: "Méthode non autorisée." });
  } catch (e) {
    return res.status(500).json({ error: "Erreur de stockage ou de traitement." });
  }
}
