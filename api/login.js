// Connexion admin : nom d'utilisateur + mot de passe -> jeton signé (12 h)
import { users, same, signToken, userOf, addAudit } from "./_lib.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {                       // vérifie une session existante
      const u = userOf(req);
      return u ? res.status(200).json({ user: u }) : res.status(401).json({ error: "Non connecté." });
    }
    if (req.method !== "POST") { res.setHeader("Allow", "GET, POST"); return res.status(405).json({ error: "Méthode non autorisée." }); }

    const all = users();
    if (!Object.keys(all).length) return res.status(503).json({ error: "Aucun compte admin configuré (variables ADMIN_USER et ADMIN_PASSWORD sur Vercel)." });
    let b = req.body;
    if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
    const name = String((b && b.username) || "").trim().toLowerCase();
    const pass = String((b && b.password) || "");
    const ok = name && all[name] !== undefined && same(pass, all[name]);
    if (!ok) { await wait(800); return res.status(401).json({ error: "Utilisateur ou mot de passe incorrect." }); }

    const t = signToken(name);
    await addAudit({ by: name, type: "login", summary: "Connexion à l'administration" });
    return res.status(200).json({ token: t.token, exp: t.exp, user: name });
  } catch (e) {
    return res.status(500).json({ error: "Erreur serveur." });
  }
}
