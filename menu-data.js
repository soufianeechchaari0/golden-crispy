// ============================================================
//  GOLDEN CRISPY — données du menu + configuration
//  Modifiez ce fichier à la main, ou utilisez admin.html pour
//  en générer une version à jour, puis re-déployez sur Vercel.
// ============================================================

const CONFIG = {
  name: "Golden Crispy",
  nameAr: "غولدن كريسبي",
  tagline: "Poulet croustillant, boxes, burgers, wraps et tacos faits pour les gourmands.",
  // ⚠️ À remplacer par les vraies informations
  whatsapp: "212600000000",            // format international, sans + ni espaces
  phoneDisplay: "+212 6 00 00 00 00",
  address: "Ajoutez ici votre adresse",
  // Horaires par semaine (Lundi → Dimanche) : ["ouverture","fermeture"], ou null = fermé. Fermeture <= ouverture : ferme après minuit.
  schedule: [["13:00", "02:00"], ["13:00", "02:00"], ["13:00", "02:00"], ["13:00", "02:00"], ["13:00", "02:00"], ["14:00", "20:00"], ["13:00", "02:00"]],
  hours: "Lun – Ven : 13h → 02h · Sam : 14h → 20h · Dim : 13h → 02h",
  mapUrl: "",                          // lien Google Maps (optionnel)
  instagram: "golden_crispy",
  currency: "DH",
  // Vidéo UGC en fond de l'accueil (optionnel) : déposez le fichier dans videos/ (mp4, ~5-8 Mo max). Absente = photos flottantes.
  heroVideo: "videos/ugc.mp4",
  heroPoster: "",
  // Chiffres du bandeau d'accueil. "to": un nombre, ou "plats" / "categories" (calculé automatiquement)
  stats: [
    { to: 100, suffix: "%", label: "Croustillant" },
    { to: "plats", label: "Plats au menu" },
    { to: 7, suffix: "j/7", label: "Service" }
  ],
  // Crédit développeur affiché en bas de page (laissez name vide pour le masquer)
  // url : lien vers la page de contacts de SOFNOLOGIE (ex. "https://votre-domaine.com/links/") — laissé vide, le bloc n'est alors pas cliquable
  developer: { name: "SOFNOLOGIE", url: "https://sofnologie.vercel.app/links/" }
};

// "img" (catégorie ou plat) est optionnel : chemin d'une photo dans le dossier images/
const MENU = [
  {
    id: "boxes", name: "Boxes", icon: "🍗", img: "images/boxes.jpg",
    items: [
      { id: "box-crispy-classique", name: "Box Crispy Classique", price: 28, img: "images/box-crispy-classique.jpg" },
      { id: "box-crispy-royal",     name: "Box Crispy Royal",     price: 30, img: "images/box-crispy-royal.jpg" },
      { id: "box-golden-crispy",    name: "Box Golden Crispy",    price: 30, img: "images/box-golden-crispy.jpg" },
      { id: "box-nuggets",          name: "Box Nuggets",          price: 25, img: "images/box-nuggets.jpg" }
    ]
  },
  {
    id: "burgers", name: "Burgers", icon: "🍔", img: "images/burgers.jpg",
    items: [
      { id: "burger-classique", name: "Burger Classique", price: 18, img: "images/burger-classique.jpg" },
      { id: "burger-royal",     name: "Burger Royal",     price: 29, img: "images/burger-royal.jpg" }
    ]
  },
  {
    id: "wraps", name: "Wraps", icon: "🌯", img: "images/wraps.jpg",
    items: [
      { id: "wrap-poulet-avocat", name: "Wrap Poulet Avocat", price: 27, img: "images/wrap-poulet-avocat.jpg" },
      { id: "wrap-royal",         name: "Wrap Royal",         price: 27, img: "images/wrap-royal.jpg" },
      { id: "wrap-classique",     name: "Wrap Classique",     price: 25, img: "images/wrap-classique.jpg" }
    ]
  },
  {
    id: "tacos", name: "Tacos", icon: "🌮", img: "images/tacos.jpg",
    items: [
      { id: "tacos-classique",   name: "Tacos Classique",   price: 25, img: "images/tacos-classique.jpg" },
      { id: "tacos-royal",       name: "Tacos Royal",       price: 30, img: "images/tacos-royal.jpg" },
      { id: "tacos-mixte",       name: "Tacos Mixte",       price: 30, img: "images/tacos-mixte.jpg" },
      { id: "tacos-cordon-bleu", name: "Tacos Cordon Bleu", price: 30, img: "images/tacos-cordon-bleu.jpg" },
      { id: "tacos-nuggets",     name: "Tacos Nuggets",     price: 24, img: "images/tacos-nuggets.jpg" }
    ]
  },
  {
    id: "sandwiches", name: "Sandwiches", icon: "🥪", img: "images/sandwiches.jpg",
    items: [
      { id: "sandwich-crispy",      name: "Sandwich Crispy",      price: 18, img: "images/sandwich-crispy.jpg" },
      { id: "sandwich-royal",       name: "Sandwich Royal",       price: 23, img: "images/sandwich-royal.jpg" },
      { id: "sandwich-cordon-bleu", name: "Sandwich Cordon Bleu", price: 20, img: "images/sandwich-cordon-bleu.jpg" },
      { id: "sandwich-nuggets",     name: "Sandwich Nuggets",     price: 20, img: "images/sandwich-nuggets.jpg" }
    ]
  },
  {
    id: "extras", name: "Extras", icon: "🍟", img: "images/extras.jpg",
    items: [
      { id: "frites-golden-crispy", name: "Frites Golden Crispy", price: 10, img: "images/frites-golden-crispy.jpg" }
    ]
  }
];


/* ---- Horaires : résumé + statut « Ouvert / Fermé » automatique (partagé menu + admin) ---- */
window.GCSCH = (function () {
  var DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"], SH = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  function mins(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || "")); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function fmt(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(s); return m ? (m[1].length < 2 ? "0" + m[1] : m[1]) + "h" + (m[2] === "00" ? "" : m[2]) : s; }
  function valid(sch) { return Array.isArray(sch) && sch.length === 7; }
  function entry(sch, i) { var e = sch[i]; return e && mins(e[0]) !== null && mins(e[1]) !== null ? e : null; }
  function lines(sch) {
    var out = [], i = 0;
    while (i < 7) {
      var e = entry(sch, i), key = e ? e[0] + "-" + e[1] : "", j = i;
      while (j + 1 < 7) { var f = entry(sch, j + 1); if ((f ? f[0] + "-" + f[1] : "") === key) j++; else break; }
      out.push((i === j ? SH[i] : SH[i] + " – " + SH[j]) + " : " + (e ? fmt(e[0]) + " → " + fmt(e[1]) : "Fermé")); i = j + 1;
    }
    return out;
  }
  function now() {
    try {
      var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      return { d: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday), m: (+p.hour) * 60 + (+p.minute) };
    } catch (e) { var n = new Date(); return { d: (n.getDay() + 6) % 7, m: n.getHours() * 60 + n.getMinutes() }; }
  }
  function status(sch) {
    if (!valid(sch)) return null;
    var any = false, k; for (k = 0; k < 7; k++) if (entry(sch, k)) any = true;
    if (!any) return { open: false, text: "Fermé" };
    var n = now(), t = entry(sch, n.d), y = entry(sch, (n.d + 6) % 7);
    if (y && mins(y[1]) <= mins(y[0]) && n.m < mins(y[1])) return { open: true, text: "Ouvert maintenant · ferme à " + fmt(y[1]) };
    if (t) { var o = mins(t[0]), c = mins(t[1]); if (c <= o ? n.m >= o : (n.m >= o && n.m < c)) return { open: true, text: "Ouvert maintenant · ferme à " + fmt(t[1]) }; if (n.m < o) return { open: false, text: "Fermé · ouvre à " + fmt(t[0]) }; }
    for (k = 1; k <= 7; k++) { var d = (n.d + k) % 7, e = entry(sch, d); if (e) return { open: false, text: "Fermé · ouvre " + (k === 1 ? "demain" : DAYS[d].toLowerCase()) + " à " + fmt(e[0]) }; }
    return { open: false, text: "Fermé" };
  }
  return { days: DAYS, valid: valid, lines: lines, summary: function (s) { return valid(s) ? lines(s).join(" · ") : ""; }, status: status };
})();
