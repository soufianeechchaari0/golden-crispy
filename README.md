# Golden Crispy — Menu digital

Site statique (HTML/CSS/JS) + petites fonctions Vercel (`api/`) pour :
- la **connexion admin** (utilisateur + mot de passe),
- la **synchronisation en direct** admin → menu des clients,
- l'**enregistrement et le suivi des commandes**,
- le **journal d'audit** (qui a fait quoi, quand).

Développé par **SOFNOLOGIE**.

## Contenu du dossier
- `index.html`, `style.css`, `app.js` : le menu pour les clients
- `admin.html` : l'administration (tableau de bord, commandes, journal, menu & infos, codes QR)
- `menu-data.js` : le menu de départ et les infos du restaurant
- `api/` : `login.js`, `menu.js`, `orders.js`, `journal.js` (+ `_lib.js` partagé)
- `images/` : logo, photos, logo SOFNOLOGIE

## 1. Avant de déployer : menu-data.js
- `whatsapp` : numéro au format `2126XXXXXXXX` (sans + ni espaces)
- `phoneDisplay`, `address`, `hours`, `instagram`, `mapUrl` (modifiables ensuite dans l'admin)
- `developer.url` : lien du bloc « Site conçu et développé par SOFNOLOGIE », à mettre sur la page de contacts de SOFNOLOGIE, par ex. `https://votre-domaine.com/links/` (vide = le bloc s'affiche mais n'est pas cliquable)

## 2. Déployer sur Vercel
1. vercel.com → **Add New → Project**, importez le dossier (GitHub conseillé) ou `npx vercel`.
2. **Framework Preset : Other**, Build Command et Output Directory vides → **Deploy**.

## 3. Activer le stockage (une seule fois)
1. Projet Vercel → **Storage → Create Database → Blob** → **Connect Project**.
2. **Settings → Environment Variables** (cochez Production, Preview, Development) :

| Variable | Rôle |
|---|---|
| `ADMIN_USER` | nom d'utilisateur admin (défaut : `admin`) |
| `ADMIN_PASSWORD` | mot de passe admin — **obligatoire** |
| `ADMIN_USERS` | *(optionnel)* plusieurs comptes : `{"sofiane":"mdp1","caisse":"mdp2"}` |
| `SESSION_SECRET` | *(conseillé)* longue phrase aléatoire qui signe les sessions |

3. **Deployments** → ⋯ → **Redeploy**.

Avec plusieurs comptes, le journal indique **quel utilisateur** a fait chaque action. Pour retirer un accès : supprimez le compte et redéployez (sa session devient invalide).

## 4. Utiliser l'admin — `https://votre-site.vercel.app/admin.html`
Connexion (la session dure 12 h), puis :
- **Tableau de bord** : commandes du jour, chiffre d'affaires, panier moyen, statuts, plats les plus commandés, dernières actions. Flèches ◀ ▶ pour changer de jour.
- **Commandes** : chaque commande envoyée par un client apparaît (liste mise à jour toutes les 8 s, bip + pastille sur l'onglet). Statuts : Nouvelle → En préparation → Prête → Terminée, ou Annulée (avec motif). Chaque changement est enregistré avec l'utilisateur et l'heure, visible dans « Historique ». Aucune commande ne peut être supprimée.
- **Journal** : toutes les actions (connexions, modifications du menu avec le détail « prix X : 29 → 31 DH », changements de statut), filtrables par type et par utilisateur.
- **Menu & infos** : prix, photos, articles, catégories, « Épuisé », contact → **Sauvegarder les modifications**.
- **Codes QR** : tables, à emporter, livraison.

## 5. Synchronisation admin ↔ menu
Quand l'admin sauvegarde, le menu des clients **se met à jour tout seul en quelques secondes** (vérification toutes les 6 s, sans rechargement de page) et affiche « Menu mis à jour ✔ ». Si un plat du panier est supprimé ou épuisé, il est retiré automatiquement. Sur le même navigateur, la mise à jour est instantanée.
Si deux admins modifient en même temps, le second est prévenu avant d'écraser le travail du premier.

## 6. Commandes
Le client envoie toujours sa commande sur **WhatsApp**, avec une **référence unique** (ex. `GC-7K2M9Q`). La même commande est enregistrée automatiquement côté admin sous cette référence, ce qui permet de la retrouver et de la suivre.
Si l'enregistrement échoue (réseau), le message WhatsApp part quand même.

## Notes
- Les photos de l'admin sont stockées dans le menu en ligne (réduites à 700 px) : gardez un nombre raisonnable de photos.
- L'enregistrement des commandes est public (comme le menu) : seules des vérifications de forme sont faites. Les commandes détaillées ne sont lisibles que par l'admin connecté.
- Hors Vercel (fichier ouvert en local), l'admin fonctionne en mode « hors ligne » : éditeur de menu + export de `menu-data.js`, sans connexion ni commandes.
