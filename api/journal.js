// Journal d'audit : toutes les actions de l'admin (connexions, menu, commandes)
import { needAuth, readAudit } from "./_lib.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ error: "Méthode non autorisée." }); }
  const user = needAuth(req, res);
  if (!user) return;
  const limit = Math.min(3000, Math.max(1, Number(req.query && req.query.limit) || 500));
  return res.status(200).json({ entries: (await readAudit()).slice(0, limit) });
}
