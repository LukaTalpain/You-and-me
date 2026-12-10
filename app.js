import * as store from "./store.js";
import * as cadeaux from "./cadeaux.js";
import * as tmdb from "./tmdb.js";
import * as coeur from "./coeur.js";

// Petits dessins (icônes des onglets et des rubriques vides). Ce sont des textes fixes, écrits ici.
const ICONES = {
  notes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z M9 12h7M9 16h5"/></svg>',
  restos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M16 3c-2 2-2 7 0 9v9"/></svg>',
  films: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M10 9.5v6l5-3z" fill="currentColor"/></svg>',
  cadeaux: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8c-1.5-4-6-4-6-1.5S10 8 12 8c2 0 6 1 6-1.5S13.5 4 12 8"/></svg>',
  envies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
};
const COCHE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
const POUBELLE = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#d6456f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
const DESSIN_CADEAU = '<svg viewBox="0 0 140 120"><ellipse cx="70" cy="110" rx="48" ry="7" fill="#d6456f22"/><rect x="30" y="50" width="80" height="56" rx="8" fill="var(--carte)" stroke="#f3c9d4" stroke-width="3"/><rect x="24" y="38" width="92" height="16" rx="5" fill="var(--haut)" stroke="#f3c9d4" stroke-width="3"/><path d="M70 38v68" stroke="#d6456f" stroke-width="6"/><path d="M70 38c-6-16-26-16-24-5s18 5 24 5c6 0 22 6 24-5s-18-11-24 5" fill="none" stroke="#d6456f" stroke-width="4"/><text x="104" y="30" font-size="18" fill="#ff8a65">♥</text></svg>';
// Icônes proposées pour les restos : des plats, puis des drapeaux de cuisines.
const ICONES_RESTOS = [..."🍕🍝🍣🍱🍙🍜🍛🥟🥡🍤🌮🌯🫔🍔🍟🌭🥙🧆🥗🥘🍲🫕🥩🍗🍖🦞🦪🐟🥐🥞🧇🍳🥯🧀🥖🍰🧁🍦🍩🍫☕🧋🍷🍺🍸🥂🌱"]
  .concat(["🇫🇷", "🇮🇹", "🇯🇵", "🇨🇳", "🇰🇷", "🇻🇳", "🇹🇭", "🇮🇳", "🇱🇧", "🇹🇷", "🇬🇷", "🇪🇸", "🇵🇹", "🇲🇽", "🇺🇸", "🇧🇷", "🇵🇪", "🇲🇦", "🇩🇿", "🇹🇳", "🇪🇹", "🇸🇳", "🇬🇧", "🇩🇪", "🇧🇪", "🇮🇱", "🇮🇷", "🇺🇦"]);
const sol = '<ellipse cx="70" cy="110" rx="48" ry="7" fill="#d6456f22"/>';
const DESSINS = {
  notes: `<svg viewBox="0 0 140 120">${sol}<rect x="34" y="18" width="72" height="84" rx="10" fill="var(--postit2)" stroke="#f5c96b" stroke-width="3" transform="rotate(-6 70 60)"/><path d="M50 46h40M50 60h40M50 74h24" stroke="#e0b44f" stroke-width="4" stroke-linecap="round" transform="rotate(-6 70 60)"/><text x="104" y="26" font-size="20" fill="#ff8a65">♥</text></svg>`,
  restos: `<svg viewBox="0 0 140 120">${sol}<circle cx="70" cy="66" r="38" fill="var(--carte)" stroke="#f3c9d4" stroke-width="3"/><circle cx="70" cy="66" r="24" fill="none" stroke="#f3c9d4" stroke-width="2"/><path d="M20 30v22a6 6 0 0 0 12 0V30M26 58v44M114 30c-7 7-7 24 0 30v42" stroke="#d6456f" stroke-width="4" stroke-linecap="round" fill="none"/><text x="62" y="74" font-size="20" fill="#ff8a65">♥</text></svg>`,
  films: `<svg viewBox="0 0 140 120">${sol}<rect x="26" y="38" width="88" height="64" rx="12" fill="var(--carte)" stroke="#f3c9d4" stroke-width="3"/><path d="M60 56v28l24-14z" fill="#d6456f"/><path d="M38 38l14-18M66 38l14-18M94 38l10-13" stroke="#f3c9d4" stroke-width="3" stroke-linecap="round"/><text x="108" y="28" font-size="20" fill="#ff8a65">♥</text></svg>`,
  envies: `<svg viewBox="0 0 140 120">${sol}<path d="M70 14l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z" fill="#ffd9a8" stroke="#f5a524" stroke-width="3" stroke-linejoin="round"/><text x="62" y="68" font-size="20" fill="#d6456f">♥</text></svg>`,
};

// Pour ajouter une rubrique (séries, voyages…) : une entrée ici + son nom dans firestore.rules.
const RUBRIQUES = {
  notes:  { nom: "Notes", titre: "Nos notes", champs: [["titre", "Titre"], ["texte", "Texte", "textarea"]],
            nouveau: "Nouvelle note", vide: ["Pas encore de note", "Codes, idées cadeaux, listes de courses… tout ce qu'on veut garder à deux.", "Écrire une note"] },
  restos: { nom: "Restos", titre: "Nos restos", notes: true, filtres: ["À tester", "Testés"], champs: [["titre", "Nom du resto"], ["details", "Lieu"], ["commentaire", "Commentaire", "textarea"]],
            nouveau: "Nouveau resto", vide: ["Aucun resto pour l'instant", "Ajoutez le prochain resto à tester, et notez-le chacun après.", "Ajouter un resto"] },
  films:  { nom: "Films", titre: "Films & séries", notes: true, filtres: ["À voir", "Vus"], champs: [["titre", "Titre du film ou de la série"], ["details", "Année, plateforme, ciné…"], ["commentaire", "Commentaire", "textarea"]],
            nouveau: "Nouveau film", vide: ["Aucun film ni série pour l'instant", "Ajoutez le prochain film ou la prochaine série à voir ensemble, et notez-les après.", "Ajouter un film"] },
  // Cadeaux : rubrique spéciale, tout son code est dans cadeaux.js.
  cadeaux: { nom: "Cadeaux", titre: "Nos cadeaux", special: true },
  envies: { nom: "À faire", titre: "À faire", coche: true, champs: [["titre", "On veut…"]],
            nouveau: "Nouvelle envie", vide: ["La liste est vide", "Patinoire, week-end, recette à tester… notez tout ce que vous voulez faire ensemble.", "Ajouter une envie"] },
};

const $ = (s) => document.querySelector(s);
let moi = null;          // utilisateur connecté
let onglet = "coeur";     // l'app s'ouvre sur l'écran « Je t'aime »
let donnees = {};        // { rubrique: [éléments] }
let membres = {};
let themes = {};          // { uid: thème choisi }
const monTheme = () => themes[moi?.uid] || localStorage.getItem("nous2-mon-theme") || "rose";        // { uid: prénom }
let ecoutes = [];        // fonctions de désabonnement
const CARNET = ["notes", "envies"];  // les deux rubriques de l'onglet « Carnet »
let dernierCarnet = "notes";
let tagChoisi = null;    // Restos : tag sélectionné au-dessus de la liste
// Tous les tags déjà utilisés dans les restos, du plus courant au plus rare.
function tousLesTags() {
  const n = new Map();
  for (const r of donnees.restos || []) for (const t of r.tags || []) n.set(t, (n.get(t) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr")).map(([t]) => t);
}
let filtre = {};         // { rubrique: 0 = Tous, 1 = À voir / À tester, 2 = Vus / Testés }
// Vu / testé = au moins un de vous deux a mis une note.
// Films : la case « Vu » décide. Anciens films sans case, et restos : vu = au moins une note.
const estVu = (item) => item.vu ?? Object.values(item.ratings || {}).some(Boolean);
const moyenne = (l) => Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 2) / 2;

// « Nouveau » : ce que l'autre a ajouté depuis ta dernière visite de la rubrique.
// La date de dernière visite est gardée sur le téléphone (une par rubrique).
let derniereVisite = {};
const cleVisite = (col) => `nous2-vu-${moi.uid}-${col}`;
function chargerVisites() {
  derniereVisite = {};
  for (const col of Object.keys(RUBRIQUES)) {
    let v = Number(localStorage.getItem(cleVisite(col)));
    if (!v) { v = Date.now(); localStorage.setItem(cleVisite(col), v); } // premier lancement : rien de « nouveau »
    derniereVisite[col] = v;
  }
}
function marquerVu(col) {
  if (!moi) return;
  derniereVisite[col] = Date.now();
  localStorage.setItem(cleVisite(col), derniereVisite[col]);
}
const estNouveau = (col, item) => item.auteur && item.auteur !== moi.uid && item.cree > derniereVisite[col];

// Crée un élément. Le texte passe par textContent : rien n'est interprété comme du HTML.
function el(tag, attrs = {}, ...enfants) {
  const n = Object.assign(document.createElement(tag), attrs);
  n.append(...enfants.filter((e) => e !== null && e !== undefined));
  return n;
}
// Pour les dessins fixes ci-dessus uniquement (jamais pour un texte tapé par vous).
const dessin = (svg, attrs = {}) => Object.assign(el("span", attrs), { innerHTML: svg });

function toast(message) {
  const t = $("#toast");
  t.textContent = message;
  t.hidden = false;
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => (t.hidden = true), 4000);
}

// Pas de "await" sur les écritures : hors ligne, la promesse n'aboutit qu'au retour du réseau.
const ecrire = (promesse) => promesse.catch((e) => toast("Échec de l'enregistrement : " + (e.code || e.message)));

const prenom = (uid) => membres[uid] || (uid === moi.uid ? "Moi" : "L'autre");
const initiale = (uid) => prenom(uid).charAt(0).toUpperCase();
// Une couleur fixe par personne : bleu pour l'un, rose pour l'autre.
function couleur(uid) {
  const tous = [...new Set([moi.uid, ...Object.keys(membres)])].sort();
  return ["#5b7cfa", "#d6456f", "#2f9e6b"][Math.max(0, tous.indexOf(uid)) % 3];
}
const avatar = (uid) => el("i", { className: "avatar", textContent: initiale(uid), title: prenom(uid), style: `background:${couleur(uid)}` });

// Une couleur de vignette qui dépend du titre (toujours la même pour un même titre).
const TEINTES = [["#ff9a8b", "#d6456f"], ["#f6c26b", "#c2410c"], ["#9bb5ff", "#5b7cfa"], ["#8fd3a8", "#2f9e6b"], ["#c8b6ff", "#7950f2"], ["#ffb38a", "#e8590c"]];
const hache = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function etoiles(n) {
  const s = el("span", { className: "etoiles", ariaLabel: n + " sur 5" }, "★".repeat(n));
  if (n < 5) s.append(el("em", { textContent: "★".repeat(5 - n) }));
  return s;
}

function dateCourte(ms) {
  if (!ms) return "";
  const jours = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / 864e5);
  if (jours <= 0) return "aujourd'hui";
  if (jours === 1) return "hier";
  if (jours < 7) return new Date(ms).toLocaleDateString("fr-FR", { weekday: "long" });
  return new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// Petits cœurs qui s'envolent depuis un élément.
function coeurs(depuis) {
  const r = depuis.getBoundingClientRect();
  for (let i = 0; i < 5; i++) {
    const c = el("i", { className: "coeur", textContent: "♥" });
    c.style.cssText = `left:${r.left + r.width / 2 - 6}px;top:${r.top}px;--x:${(i - 2) * 14}px;animation-delay:${i * 60}ms`;
    document.body.append(c);
    setTimeout(() => c.remove(), 1400);
  }
}

function carte(col, item, index) {
  const c = carteSansBadge(col, item, index);
  if (estNouveau(col, item)) {
    c.classList.add("nouvelle");
    c.append(el("span", { className: "nouveau", textContent: "nouveau" }));
  }
  return c;
}

function carteSansBadge(col, item, index) {
  const r = RUBRIQUES[col];
  const ouvrir = () => ouvrirFiche(col, item);

  if (r.coche) {
    const caseACocher = el("button", { type: "button", className: "case", ariaLabel: item.fait ? "Marquer à faire" : "Marquer fait" });
    caseACocher.innerHTML = COCHE;
    caseACocher.onclick = () => {
      if (!item.fait) { coeurs(caseACocher); caseACocher.classList.add("pop"); }
      ecrire(store.modifier(col, item.id, { fait: !item.fait }));
    };
    return el("div", { className: "carte ligne" + (item.fait ? " fait" : "") },
      caseACocher, el("button", { type: "button", className: "titre", textContent: item.titre, onclick: ouvrir }));
  }

  if (!r.notes) { // Notes : post-it de couleur
    const c = el("button", { type: "button", className: "carte postit", onclick: ouvrir, style: `background:var(--postit${(index % 4) + 1})` },
      el("h2", { textContent: item.titre }));
    if (item.texte) c.append(el("div", { className: "sous apercu", textContent: item.texte }));
    const par = el("div", { className: "par" });
    if (item.auteur) par.append(avatar(item.auteur), prenom(item.auteur) + " · ");
    par.append(dateCourte(item.cree));
    c.append(par);
    return c;
  }

  // Films et restos
  const [c1, c2] = TEINTES[hache(item.titre) % TEINTES.length];
  // Film pas encore vu : les étoiles disent l'envie de le voir. Sinon : la note.
  const enAttente = col === "films" && !estVu(item);
  const notes = (enAttente ? item.envie : item.ratings) || {};
  const valeurs = Object.values(notes).filter(Boolean);
  let badge = null;
  if (enAttente) {
    if (valeurs.length) badge = el("span", { className: "badge envie", textContent: "envie " + moyenne(valeurs).toLocaleString("fr-FR") + " ★" });
  } else if (!notes[moi.uid] && valeurs.length) badge = el("span", { className: "badge toi", textContent: "à toi !" });
  else if (valeurs.length) badge = el("span", { className: "badge", textContent: moyenne(valeurs).toLocaleString("fr-FR") + " ★" });
  const c = el("div", { className: "carte notee" + (enAttente ? " a-voir" : ""), role: "button", tabIndex: 0, onclick: ouvrir },
    item.poster
      ? el("img", { className: "vignette", src: item.poster, alt: "", loading: "lazy" })
      : item.emoji
      ? el("span", { className: "vignette icone-resto", textContent: item.emoji })
      : el("span", { className: "vignette", textContent: item.titre.charAt(0).toUpperCase(), style: `background:linear-gradient(160deg,${c1},${c2})` }),
    el("h2", { textContent: item.titre }),
    badge || el("span"),
    el("div", { className: "sous", textContent: item.details || item.commentaire || "" }));
  const ligne = el("div", { className: "notes" });
  const uids = new Set([moi.uid, ...Object.keys(membres), ...Object.keys(notes)]);
  for (const uid of uids) {
    ligne.append(el("span", {}, avatar(uid), notes[uid] ? etoiles(notes[uid]) : el("span", { className: "sous", textContent: enAttente ? "pas d'envie notée" : "pas encore noté" })));
  }
  c.append(ligne);
  if (item.tags?.length) c.append(el("div", { className: "etiquettes" }, ...item.tags.map((t) => el("span", { textContent: t }))));
  if (enAttente) {
    // Case « Vu » : un toucher et le film passe dans « Vus ».
    const vu = el("button", { type: "button", className: "case-vu", ariaLabel: "Marquer comme vu" }, dessin(COCHE), el("span", { textContent: "Vu ?" }));
    vu.onclick = (e) => {
      e.stopPropagation();
      coeurs(vu);
      ecrire(store.modifier(col, item.id, { vu: true }));
      toast("Vu ! Touche la carte pour lui mettre ta note.");
    };
    c.append(vu);
  }
  return c;
}

function afficher(animer = false) {
  const r = RUBRIQUES[onglet];
  $("#titre").textContent = r ? r.titre : "Nous deux";
  const profil = $("#btn-profil");
  profil.textContent = initiale(moi.uid);
  profil.style.background = couleur(moi.uid);
  profil.ariaLabel = "Profil";
  // Barre du bas : Notes et À faire partagent un seul onglet « Carnet ».
  const dansCarnet = CARNET.includes(onglet);
  if (dansCarnet) dernierCarnet = onglet;
  coeur.appliquerTheme(coeur.themeDuJour(monTheme()));
  const boutons = Object.entries(RUBRIQUES).filter(([cle]) => cle !== "envies").map(([cle, { nom }]) => {
    const groupe = cle === "notes" ? CARNET : [cle];
    const actif = groupe.includes(onglet);
    const b = el("button", { type: "button", className: actif ? "actif" : "",
      onclick: () => {
        if (actif) { if (cle === "cadeaux" && cadeaux.personneOuverte()) { cadeaux.fermerPersonne(); scrollTo(0, 0); afficher(true); } return; }
        marquerVu(onglet); cadeaux.fermerPersonne(); onglet = cle === "notes" ? dernierCarnet : cle; scrollTo(0, 0); afficher(true);
      } });
    b.innerHTML = ICONES[cle];
    b.append(cle === "notes" ? "Carnet" : nom);
    const nouv = groupe.some((g) => g !== onglet && (g === "cadeaux" ? [...(donnees.cadeaux || []), ...cadeaux.lesIdees()] : (donnees[g] || [])).some((i) => estNouveau(g, i)));
    if (!actif && nouv) b.append(el("i", { className: "point", ariaLabel: "nouveau" }));
    return b;
  });
  // Bouton cœur rond au milieu de la barre.
  const bCoeur = el("button", { type: "button", className: "bouton-coeur" + (onglet === "coeur" ? " actif" : ""), ariaLabel: "Je t'aime",
    onclick: () => { if (onglet !== "coeur") { marquerVu(onglet); cadeaux.fermerPersonne(); onglet = "coeur"; scrollTo(0, 0); afficher(true); } } });
  bCoeur.append(dessin(coeur.ICONE_COEUR, { className: "rond" }));
  if (coeur.pointCoeur()) bCoeur.append(el("i", { className: "point" }));
  boutons.splice(2, 0, bCoeur);
  $("#onglets").replaceChildren(...boutons);
  $("#ajouter").hidden = onglet === "coeur";
  if (onglet === "coeur") {
    for (const id of ["#carnet", "#progression", "#filtres", "#tags", "#btn-modifier"]) $(id).hidden = true;
    $("#btn-profil").hidden = false;
    $("#titre").textContent = "Nous deux";
    return coeur.afficher($("#liste"));
  }

  // Interrupteur Notes / À faire en haut du carnet.
  const seg = $("#carnet");
  seg.hidden = !dansCarnet;
  if (dansCarnet) {
    $("#titre").textContent = "Notre carnet";
    seg.style.setProperty("--pos", CARNET.indexOf(onglet));
    seg.replaceChildren(...CARNET.map((cle) => {
      const nb = (donnees[cle] || []).filter((i) => !i.fait).length;
      const b = el("button", { type: "button", className: cle === onglet ? "actif" : "",
        onclick: () => { if (cle !== onglet) { marquerVu(onglet); onglet = cle; afficher(true); } } },
        RUBRIQUES[cle].nom, el("span", { className: "compte", textContent: nb }));
      if (cle !== onglet && (donnees[cle] || []).some((i) => estNouveau(cle, i))) b.append(el("i", { className: "point" }));
      return b;
    }));
  }
  $("#tags").hidden = true;
  if (r.special) {
    const p = cadeaux.personneOuverte();
    $("#titre").replaceChildren(p
      ? el("button", { type: "button", className: "retour", textContent: "‹ Cadeaux", onclick: () => { cadeaux.fermerPersonne(); afficher(true); } })
      : r.titre);
    $("#progression").hidden = true;
    $("#filtres").hidden = true;
    $("#btn-modifier").hidden = !p;
    $("#btn-profil").hidden = !!p;
    return cadeaux.afficher($("#liste"), animer);
  }
  $("#btn-modifier").hidden = true;
  $("#btn-profil").hidden = false;
  // Restos et films : le plus d'étoiles en haut (moyenne de nous deux), les non notés en bas.
  // Films pas encore vus : on classe selon l'envie. Ailleurs : non faits d'abord, puis les plus récents.
  const score = (i) => {
    const v = Object.values((onglet === "films" && !estVu(i) ? i.envie : i.ratings) || {}).filter(Boolean);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : -1;
  };
  const items = [...(donnees[onglet] || [])].sort((a, b) =>
    (!!a.fait - !!b.fait) || (r.notes ? score(b) - score(a) : 0) || b.cree - a.cree);

  const prog = $("#progression");
  prog.hidden = !r.coche || !items.length;
  if (!prog.hidden) {
    const faits = items.filter((i) => i.fait).length;
    const barre = el("div", { className: "barre" }, el("i", { style: `width:${(faits / items.length) * 100}%` }));
    prog.replaceChildren(el("span", { textContent: `${faits} sur ${items.length} fait${faits > 1 ? "s" : ""}${faits && faits === items.length ? ", bravo vous deux ♥" : ""}` }), barre);
  }

  const barreFiltres = $("#filtres");
  barreFiltres.hidden = !r.filtres;
  let visibles = items;
  if (!barreFiltres.hidden) {
    const choisi = filtre[onglet] || 0;
    const groupes = [items, items.filter((i) => !estVu(i)), items.filter(estVu)];
    visibles = groupes[choisi];
    barreFiltres.replaceChildren(...["Tous", ...r.filtres].map((nom, n) =>
      el("button", { type: "button", className: n === choisi ? "actif" : "", ariaPressed: String(n === choisi),
        onclick: () => { filtre[onglet] = n; afficher(true); } },
        nom, el("span", { className: "compte", textContent: groupes[n].length }))));
    barreFiltres.style.setProperty("--pos", choisi);
  }

  // Restos : rangée de tags pour choisir selon l'envie du moment.
  const rangeeTags = $("#tags");
  const tags = onglet === "restos" ? tousLesTags() : [];
  if (tagChoisi && !tags.includes(tagChoisi)) tagChoisi = null;
  rangeeTags.hidden = !tags.length;
  if (tags.length) {
    if (tagChoisi) visibles = visibles.filter((i) => (i.tags || []).includes(tagChoisi));
    rangeeTags.replaceChildren(...tags.map((t) => el("button", { type: "button", className: t === tagChoisi ? "on" : "", textContent: t,
      ariaPressed: String(t === tagChoisi), onclick: () => { tagChoisi = tagChoisi === t ? null : t; afficher(true); } })));
  }

  const liste = $("#liste");
  liste.classList.toggle("anim", animer);
  const [titreVide, texteVide, boutonVide] = r.vide;
  const rienIci = el("p", { className: "rien", textContent: (filtre[onglet] === 1 ? "Tout est noté, bravo !" : "Rien de noté pour l'instant.") });
  liste.replaceChildren(...(items.length
    ? (visibles.length ? visibles.map((i, n) => carte(onglet, i, n)) : [rienIci])
    : [el("div", { className: "vide" }, dessin(DESSINS[onglet]), el("b", { textContent: titreVide }),
        el("p", { textContent: texteVide }),
        el("button", { type: "button", className: "principal", textContent: boutonVide, onclick: () => ouvrirFiche(onglet) }))]));
}

// ---------- Fiche qui glisse du bas ----------
const fiche = $("#fiche");
const formFiche = $("#form-fiche");
const fermerFiche = () => fiche.close();
fiche.addEventListener("click", (e) => { if (e.target === fiche) fermerFiche(); }); // toucher le fond grisé ferme

// Glisser la fiche vers le bas pour la fermer, comme sur iPhone.
// Ça marche depuis n'importe où sur la fiche, tant qu'elle est tout en haut de son défilement.
const poignee = () => el("div", { className: "zone-poignee" }, el("div", { className: "poignee" }));
{
  let depart = null, decalage = 0, enCours = false, debut = 0;
  const suivre = (y) => {
    decalage = Math.max(0, y - depart);
    formFiche.style.transform = `translateY(${decalage}px)`;
    fiche.style.setProperty("--fond-opacite", String(Math.max(0, 1 - decalage / 400)));
  };
  const lacher = () => {
    if (depart === null) return;
    const rapide = decalage > 40 && decalage / (Date.now() - debut) > 0.6;
    depart = null;
    formFiche.style.transition = "";
    if (enCours && (decalage > 110 || rapide)) {
      formFiche.style.transform = "translateY(110%)";
      setTimeout(fermerFiche, 200);
    } else {
      formFiche.style.transform = "";
      fiche.style.removeProperty("--fond-opacite");
    }
    enCours = false;
  };
  // Doigt (iPhone)
  formFiche.addEventListener("touchstart", (e) => {
    const zoneTexte = e.target.closest("textarea");
    if (formFiche.scrollTop > 0 || (zoneTexte && zoneTexte.scrollTop > 0)) return;
    depart = e.touches[0].clientY; decalage = 0; enCours = false; debut = Date.now();
  }, { passive: true });
  formFiche.addEventListener("touchmove", (e) => {
    if (depart === null) return;
    const dy = e.touches[0].clientY - depart;
    if (!enCours) {
      if (dy < -4) { depart = null; return; }    // on fait défiler vers le haut : pas de glissement
      if (dy < 8) return;
      enCours = true; formFiche.style.transition = "none";
      document.activeElement?.blur?.();          // range le clavier
    }
    e.preventDefault();
    suivre(e.touches[0].clientY);
  }, { passive: false });
  formFiche.addEventListener("touchend", lacher);
  formFiche.addEventListener("touchcancel", lacher);
  // Souris (ordinateur) : seulement par la petite barre du haut
  formFiche.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || !e.target.closest(".zone-poignee")) return;
    depart = e.clientY; decalage = 0; enCours = true; debut = Date.now();
    formFiche.style.transition = "none";
    formFiche.setPointerCapture(e.pointerId);
  });
  formFiche.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && depart !== null) suivre(e.clientY); });
  formFiche.addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") lacher(); });
}

function ouvrirFeuille(contenu, onsubmit) {
  formFiche.replaceChildren(poignee(), ...contenu);
  formFiche.onsubmit = (e) => { e.preventDefault(); onsubmit(); };
  formFiche.style.transform = "";
  fiche.style.removeProperty("--fond-opacite");
  fiche.showModal();
}

// Petite fenêtre au centre. Renvoie une promesse : true si on confirme.
function demander({ titre, texte, oui, non = "Annuler" }) {
  const alerte = $("#alerte");
  return new Promise((ok) => {
    const fin = (rep) => { alerte.close(); ok(rep); };
    $("#form-alerte").replaceChildren(
      dessin(POUBELLE, { className: "icone-ronde" }),
      el("h3", { textContent: titre }),
      el("p", { textContent: texte }),
      el("div", { className: "actions" },
        el("button", { type: "button", textContent: non, onclick: () => fin(false) }),
        el("button", { type: "button", className: "danger", textContent: oui, onclick: () => fin(true) })));
    alerte.oncancel = () => ok(false);
    alerte.showModal();
  });
}

function ouvrirFiche(col, item) {
  const r = RUBRIQUES[col];
  const saisies = {};
  const ancienneNote = item?.ratings?.[moi.uid] || 0;
  let note = ancienneNote;

  const champs = r.champs.map(([cle, libelle, type]) => {
    const s = el(type === "textarea" ? "textarea" : "input", { value: item?.[cle] || "", required: cle === "titre" });
    if (type === "textarea") s.rows = col === "notes" ? 9 : 3;
    saisies[cle] = s;
    return el("label", {}, libelle, s);
  });

  // Films : suggestions TMDB pendant qu'on tape le titre.
  let choixTmdb = null;
  if (col === "films" && tmdb.actif) {
    const titre = saisies.titre;
    const liste = el("div", { className: "suggestions", hidden: true });
    titre.autocomplete = "off";
    titre.placeholder = "Tape un titre, je propose…";
    champs.splice(champs.indexOf(titre.parentElement) + 1, 0, liste); // hors du <label>, sinon Safari détourne le toucher
    let minuteur = null, requete = null;
    titre.addEventListener("input", () => {
      choixTmdb = null;
      clearTimeout(minuteur);
      requete?.abort();
      const texte = titre.value.trim();
      if (texte.length < 2) { liste.hidden = true; return; }
      minuteur = setTimeout(async () => {
        requete = new AbortController();
        try {
          const resultats = await tmdb.chercher(texte, requete.signal);
          liste.replaceChildren(...resultats.map((f) => el("button", { type: "button", className: "suggestion", onclick: () => {
            choixTmdb = f;
            titre.value = f.titre;
            if (saisies.details && !saisies.details.value.trim()) saisies.details.value = [f.annee, f.genre].filter(Boolean).join(" · ");
            liste.hidden = true;
          } },
            f.poster ? el("img", { src: f.poster, alt: "", loading: "lazy" }) : el("span", { className: "sans-affiche", textContent: "🎬" }),
            el("span", {}, el("b", { textContent: f.titre }), el("small", { textContent: [f.annee, f.genre].filter(Boolean).join(" · ") })))));
          liste.hidden = !resultats.length;
        } catch (e) {
          if (e.name !== "AbortError") liste.hidden = true;
        }
      }, 300);
    });
  }

  // Films : case « Vu ». Avant d'avoir vu le film, les étoiles = mon envie ; après = ma note.
  const estFilm = col === "films";
  const ancienneEnvie = item?.envie?.[moi.uid] || 0;
  let envie = ancienneEnvie;
  let vu = estFilm ? (item ? estVu(item) : false) : true;
  let blocNote = null, blocVu = null;
  if (r.notes) {
    const choix = el("div", { className: "choix" + (vu ? "" : " rose") });
    const titreNote = el("span", {});
    const dessiner = () => {
      const valeur = vu ? note : envie;
      titreNote.textContent = vu ? "Ma note" : "Mon envie de le voir";
      choix.className = "choix" + (vu ? "" : " rose");
      choix.replaceChildren(...[1, 2, 3, 4, 5].map((n) =>
        el("button", { type: "button", textContent: "★", className: n <= valeur ? "" : "eteinte", ariaLabel: n + " étoiles",
          onclick: () => { if (vu) note = note === n ? 0 : n; else envie = envie === n ? 0 : n; dessiner(); } })));
    };
    dessiner();
    blocNote = el("div", { className: "groupe" }, titreNote, choix); // pas de <label> : sur iPhone il renverrait le toucher vers la 1re étoile
    if (estFilm) {
      const caseVu = el("input", { type: "checkbox", className: "switch", checked: vu });
      caseVu.onchange = () => { vu = caseVu.checked; dessiner(); };
      blocVu = el("label", { className: "bascule" }, el("span", {}, "👀 Déjà vu", el("small", { textContent: "Coche quand vous l'avez vu" })), caseVu);
    }
  }

  // Restos : une icône (plat, pays ou n'importe quel emoji). Vide = l'initiale du nom.
  let blocIcone = null;
  if (col === "restos") {
    const { saisie, rangee } = cadeaux.choixEmoji(ICONES_RESTOS, item?.emoji || "", true);
    saisie.placeholder = (item?.titre || "?").charAt(0).toUpperCase();
    saisies.emoji = saisie;
    blocIcone = el("div", { className: "groupe" }, "Icône", el("div", { className: "tete-emoji" }, saisie,
      el("span", { className: "sous", textContent: "Un plat ou un pays ci-dessous, ou ＋ pour n'importe quel emoji. Sans icône, l'initiale du nom s'affiche." })), rangee);
  }

  // Restos : choix des tags + création d'un nouveau tag.
  let mesTags = [...(item?.tags || [])], blocTags = null;
  if (col === "restos") {
    const puces = el("div", { className: "choix-tags" });
    const nouveau = el("input", { placeholder: "Nouveau tag (ex. 🍣 japonais)", maxLength: 24, enterKeyHint: "done" });
    const ajouterTag = () => {
      const t = nouveau.value.trim().toLowerCase();
      if (t && !mesTags.includes(t)) mesTags.push(t);
      nouveau.value = "";
      dessinerTags();
    };
    nouveau.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ajouterTag(); } });
    const dessinerTags = () => {
      const proposes = [...new Set([...tousLesTags(), ...mesTags])];
      puces.replaceChildren(...proposes.map((t) => el("button", { type: "button", textContent: t, className: mesTags.includes(t) ? "on" : "",
        onclick: () => { mesTags = mesTags.includes(t) ? mesTags.filter((x) => x !== t) : [...mesTags, t]; dessinerTags(); } })));
    };
    dessinerTags();
    blocTags = el("div", { className: "bloc-tags" }, el("span", { className: "libelle", textContent: "Tags" }), puces,
      el("div", { className: "ajout-tag" }, nouveau, el("button", { type: "button", textContent: "Ajouter", onclick: ajouterTag })));
  }

  // Fiche existante : on ne met pas le curseur dans un champ, pour ne pas ouvrir le clavier.
  const entete = el("h3", { textContent: item ? item.titre : r.nouveau, tabIndex: -1, autofocus: !!item });
  const contenu = [entete, ...champs];
  if (blocIcone) contenu.push(blocIcone);
  if (blocTags) contenu.push(blocTags);
  if (blocVu) contenu.push(blocVu);
  if (blocNote) contenu.push(blocNote);
  contenu.push(el("div", { className: "actions" },
    el("button", { type: "button", textContent: "Annuler", onclick: fermerFiche }),
    el("button", { className: "principal", textContent: item ? "Enregistrer" : "Ajouter" })));
  if (item) {
    contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer", onclick: async () => {
      const ok = await demander({ titre: `Supprimer « ${item.titre} » ?`, texte: "Ça disparaîtra aussi chez l'autre.", oui: "Supprimer", non: "Garder" });
      if (!ok) return;
      ecrire(store.supprimer(col, item.id));
      fermerFiche();
    } }));
  }

  ouvrirFeuille(contenu, () => {
    const valeurs = Object.fromEntries(Object.entries(saisies).map(([k, s]) => [k, s.value.trim()]));
    if (!valeurs.titre) return toast("Il faut un titre.");
    if (choixTmdb && choixTmdb.titre === valeurs.titre) {
      const { tmdbId, tmdbType, poster, annee } = choixTmdb;
      Object.assign(valeurs, { tmdbId, tmdbType, poster, annee });
    }
    if (item) {
      // Seuls les champs modifiés sont envoyés, pour ne pas écraser ceux de l'autre.
      const changes = Object.fromEntries(Object.entries(valeurs).filter(([k, v]) => v !== (item[k] || "")));
      const nouvelleNote = note !== ancienneNote ? note : undefined;
      if (col === "restos" && JSON.stringify(mesTags) !== JSON.stringify(item.tags || [])) changes.tags = mesTags;
      if (estFilm) {
        if (vu !== estVu(item)) changes.vu = vu;
        if (envie !== ancienneEnvie) changes[`envie.${moi.uid}`] = envie;
      }
      if (Object.keys(changes).length || nouvelleNote !== undefined)
        ecrire(store.modifier(col, item.id, changes, moi.uid, nouvelleNote));
    } else {
      const doc = { ...valeurs, cree: Date.now() };
      if (r.notes) doc.ratings = note && vu ? { [moi.uid]: note } : {};
      if (col === "restos") doc.tags = mesTags;
      if (estFilm) { doc.vu = vu; doc.envie = envie ? { [moi.uid]: envie } : {}; }
      if (r.coche) doc.fait = false;
      doc.auteur = moi.uid;
      ecrire(store.creer(col, doc));
    }
    fermerFiche();
  });
}

// Profil : ton identité vient de ton compte (e-mail + mot de passe), pas d'un choix dans l'app.
function ouvrirProfil() {
  const avant = monTheme();
  let choisi = avant;
  const nom = el("input", { value: membres[moi.uid] || "", maxLength: 30, placeholder: "Ton prénom", autocomplete: "given-name" });
  const grand = el("span", { className: "avatar grand", textContent: initiale(moi.uid), style: `background:${couleur(moi.uid)}` });
  const pastilles = el("div", { className: "themes" });
  const impose = coeur.themeImpose();
  const dessinerThemes = () => pastilles.replaceChildren(...Object.entries(coeur.THEMES).map(([cle, t]) =>
    el("button", { type: "button", className: cle === choisi ? "on" : "", ariaPressed: String(cle === choisi), onclick: () => {
      choisi = cle; dessinerThemes();
      if (!impose) coeur.appliquerTheme(cle); // aperçu immédiat
    } }, el("i", { style: `background:linear-gradient(135deg,${t.a},${t.b})` }), `${t.emoji} ${t.nom}`)));
  dessinerThemes();
  const annuler = () => { coeur.appliquerTheme(coeur.themeDuJour(avant)); fermerFiche(); };
  const contenu = [
    // Le titre prend le focus à l'ouverture : le clavier ne s'ouvre pas tout seul.
    el("div", { className: "tete-profil", tabIndex: -1, autofocus: true }, grand,
      el("div", {}, el("h3", { textContent: prenom(moi.uid) }), el("span", { className: "sous", textContent: moi.email || "" }))),
    el("label", {}, "Mon prénom", nom),
    el("div", { className: "groupe" }, "Mon thème", pastilles,
      el("span", { className: "sous", textContent: impose
        ? `Aujourd'hui tu as le thème de ${prenom(impose.uid)}, qui t'a dit je t'aime en premier 😉. Le tien revient à minuit.`
        : "Si l'autre te dit « je t'aime » avant toi, tu auras son thème jusqu'à minuit." })),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Annuler", onclick: annuler }),
      el("button", { className: "principal", textContent: "Enregistrer" })),
    el("button", { type: "button", className: "supprimer", textContent: "Se déconnecter", onclick: async () => {
      annuler();
      if (await demander({ titre: "Se déconnecter ?", texte: "Il faudra remettre ton e-mail et ton mot de passe.", oui: "Déconnexion" })) store.deconnecter();
    } }),
  ];
  ouvrirFeuille(contenu, () => {
    const champs = {};
    const n = nom.value.trim().slice(0, 30);
    if (n && n !== membres[moi.uid]) champs.nom = n;
    if (choisi !== avant) { champs.theme = choisi; localStorage.setItem("nous2-mon-theme", choisi); themes[moi.uid] = choisi; }
    if (Object.keys(champs).length) ecrire(store.majMembre(moi.uid, champs));
    fermerFiche();
    afficher();
  });
  fiche.addEventListener("close", () => coeur.appliquerTheme(coeur.themeDuJour(monTheme())), { once: true });
}

function montrer(id) {
  for (const x of ["chargement", "connexion", "app"]) $("#" + x).hidden = x !== id;
}

function demarrer(utilisateur) {
  ecoutes.forEach((stop) => stop());
  ecoutes = []; donnees = {}; membres = {}; themes = {};
  coeur.arreter(); onglet = "coeur";
  cadeaux.setPersonnes([]); cadeaux.setIdees([]); cadeaux.fermerPersonne();
  moi = utilisateur;
  fiche.close();
  if (!moi) return montrer("connexion");
  const erreur = (e) => toast(e.code === "permission-denied"
    ? "Accès refusé : vérifie les UID dans les règles Firestore." : "Erreur : " + e.code);
  const erreurCadeaux = (e) => toast(e.code === "permission-denied"
    ? "Cadeaux : il faut publier les nouvelles règles Firestore (voir le message de Claude)." : "Erreur : " + e.code);
  ecoutes.push(store.ecouter("personnes", (l) => { donnees.cadeaux = l; cadeaux.setPersonnes(l); afficher(); }, erreurCadeaux));
  // Idées : celles qui ne sont pas secrètes + toutes les miennes (secrètes comprises).
  let partagees = [], miennes = [];
  const fusion = () => { const m = new Map([...partagees, ...miennes].map((i) => [i.id, i])); cadeaux.setIdees([...m.values()]); afficher(); };
  ecoutes.push(store.ecouterSi("idees", "secret", false, (l) => { partagees = l; fusion(); }, erreurCadeaux));
  ecoutes.push(store.ecouterSi("idees", "auteur", moi.uid, (l) => { miennes = l; fusion(); }, erreurCadeaux));
  for (const col of Object.keys(RUBRIQUES).filter((k) => !RUBRIQUES[k].special))
    ecoutes.push(store.ecouter(col, (items) => {
      const premier = !donnees[col];
      donnees[col] = items;
      afficher(premier && col === onglet);
    }, erreur));
  ecoutes.push(store.ecouter("membres", (l) => {
    membres = Object.fromEntries(l.filter((m) => m.nom).map((m) => [m.id, m.nom]));
    themes = Object.fromEntries(l.filter((m) => m.theme).map((m) => [m.id, m.theme]));
    if (themes[moi.uid]) localStorage.setItem("nous2-mon-theme", themes[moi.uid]);
    afficher();
  }, erreur));
  coeur.suivreJour();
  chargerVisites();
  montrer("app");
  afficher();
}

// Quand on quitte l'app, la rubrique ouverte compte comme vue.
document.addEventListener("visibilitychange", () => { if (document.hidden) marquerVu(onglet); });

$("#ajouter").onclick = () => (onglet === "cadeaux" ? cadeaux.ajouter() : ouvrirFiche(onglet));
$("#btn-modifier").onclick = () => cadeaux.modifierPersonne();

coeur.init({
  el, avatar, prenom, toast, ecrire,
  moi: () => moi,
  monTheme,
  autreUid: () => Object.keys(membres).find((u) => u !== moi.uid) || null,
  rafraichir: () => { if (moi) afficher(); },
});

cadeaux.init({
  el, dessin, avatar, prenom, toast, ecrire, demander, ouvrirFeuille, fermerFiche, DESSIN_CADEAU,
  moi: () => moi,
  estNouveau: (i) => estNouveau("cadeaux", i),
  rafraichir: (animer) => afficher(animer),
});
$("#btn-profil").onclick = ouvrirProfil;

$("#connexion").onsubmit = async (e) => {
  e.preventDefault();
  const { email, mdp } = e.target.elements;
  try {
    await store.connecter(email.value, mdp.value);
    e.target.reset();
  } catch (err) {
    toast("Connexion impossible : " + err.code);
  }
};

if (store.configuree) store.surConnexion(demarrer);
else $("#chargement").textContent = "Firebase n'est pas encore configuré : remplis firebase-config.js (voir README).";

if ("serviceWorker" in navigator) {
  // Quand une nouvelle version de l'app arrive, on recharge une fois pour l'afficher tout de suite.
  const avait = !!navigator.serviceWorker.controller;
  let recharge = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (avait && !recharge) { recharge = true; location.reload(); }
  });
  navigator.serviceWorker.register("sw.js").then((r) => r.update()).catch(() => {});
}
