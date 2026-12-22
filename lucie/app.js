import * as store from "./store.js";
import { NOUVEAUTES, CONSTRUITES } from "./nouveautes.js";
import { COURSES } from "./f1.js";
import * as dessin from "./dessin.js";
import * as lego from "./lego.js";

// Mot affiché une fois le cadeau ouvert.
const MOT = { titre: "Joyeux Noël Lucie !", texte: "Cette app est à toi. Tu choisis ses couleurs, ses rubriques, et si tu veux autre chose, tu le demandes et ça arrive.", signe: "Luka" };

// Les sortes de rubriques. Pour en inventer une autre : une entrée ici + son affichage dans carte().
const TYPES = {
  notes: { nom: "Notes", aide: "Un titre et du texte libre", titre: "Titre", vide: "Idées, recettes, codes, listes de courses : écris ce que tu veux garder." },
  liste: { nom: "Liste à cocher", aide: "Des choses à faire, à acheter, à emporter", titre: "À faire", vide: "Ajoute une première chose, tu la cocheras une fois faite." },
  avis: { nom: "Avis avec étoiles", aide: "Films, livres, restos, avec ta note sur 5", titre: "Nom", vide: "Ajoute ce que tu as aimé, détesté, ou ce que tu veux essayer." },
  collection: { nom: "Collection", aide: "Chaque chose avance d'étape en étape, comme les Lego", titre: "Nom", vide: "Ajoute ce que tu as déjà et ce qui te fait envie." },
  // Une collection reliée au catalogue Lego (rub.source = "lego").
  lego: { nom: "Lego", aide: "Cherche une boîte : photo, pièces, figurines et manuel", base: "collection", source: "lego", etats: "J'en rêve, À monter, Monté" },
  dessins: { nom: "Dessins et photos", aide: "Dessine dans l'app ou ajoute une photo", titre: "Titre", vide: "Dessine directement ici, ou prends en photo un dessin fait sur papier." },
  f1: { nom: "Formule 1", aide: "Le calendrier 2027, avec ta note pour chaque course", titre: "", vide: "" },
  dates: { nom: "Dates", aide: "Anniversaires, vacances, avec les jours restants", titre: "Quoi ?", vide: "Ajoute une date et l'app compte les jours." },
};
const DEPART = {
  nom: "Lucie", phrase: "", couleur: "#00803c", mode: "auto", police: "ronde",
  rubriques: [
    { id: "lego", nom: "Lego", emoji: "🧱", type: "collection", source: "lego", etats: ["J'en rêve", "À monter", "Monté"] },
    { id: "f1", nom: "Formule 1", emoji: "🏎️", type: "f1" },
    { id: "dessins", nom: "Dessins", emoji: "🎨", type: "dessins" },
    { id: "notes", nom: "Notes", emoji: "📝", type: "notes" },
    { id: "afaire", nom: "À faire", emoji: "✅", type: "liste" },
    { id: "dates", nom: "Dates", emoji: "🎂", type: "dates" },
  ],
};
const COULEURS = [["Vert", "#00803c"], ["Olive", "#6b7a1f"], ["Soleil", "#f2b632"], ["Orange", "#e2622b"], ["Cerise", "#c42847"],
  ["Rose", "#e56b9f"], ["Violet", "#7a4fd0"], ["Bleu", "#2b62d9"], ["Lagon", "#1a93a8"]];
const POLICES = [["ronde", "Ronde"], ["classique", "Classique"], ["livre", "Livre"], ["machine", "Machine"]];
const MODES = [["auto", "Comme le téléphone"], ["clair", "Clair"], ["sombre", "Sombre"]];
const EMOJIS = [..."🧱🎨🏁🏆📝✅🍿🎂📚🎵🎮🍝🍰☕🛒💡💸🎁👗💄🌱🐶🐱🏃🧘💪🏠🧳🏖🎨📷💌💼🎓🧶🔑⭐🌙🔥🦋"];

const $ = (s) => document.querySelector(s);
let moi = null, reglages = null, elements = [], demandes = [], arrets = [];
let page = "accueil";        // "accueil", "demandes", "style", ou l'id d'une rubrique
let erreurDemandes = false;

// Crée un élément. Le texte passe par textContent : rien n'est interprété comme du HTML.
function el(tag, attrs = {}, ...enfants) {
  const n = Object.assign(document.createElement(tag), attrs);
  n.append(...enfants.flat().filter((e) => e !== null && e !== undefined && e !== false));
  return n;
}
const bouton = (textContent, onclick, className = "") => el("button", { type: "button", textContent, onclick, className });
function toast(message) {
  const t = $("#toast");
  // Une fiche ouverte passe devant toute la page : le message se met alors dedans.
  ($("#fiche").open ? $("#fiche") : document.body).append(t);
  t.textContent = message; t.hidden = false;
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => (t.hidden = true), 4000);
}
// Pas de "await" sur les écritures : hors ligne, la promesse n'aboutit qu'au retour du réseau.
const ecrire = (p) => p.catch((e) => toast("Pas enregistré : " + (e.code || e.message)));
const regler = (champs) => { reglages = { ...reglages, ...champs }; ecrire(store.majReglages(moi.uid, champs)); appliquerStyle(); afficher(); };
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

// ---------- Couleurs ----------
const nuit = matchMedia("(prefers-color-scheme: dark)");
nuit.addEventListener("change", () => reglages && appliquerStyle());
function appliquerStyle() {
  const h = document.documentElement, c = reglages.couleur;
  h.dataset.mode = reglages.mode === "auto" ? (nuit.matches ? "sombre" : "clair") : reglages.mode;
  h.dataset.police = reglages.police;
  h.style.setProperty("--accent", c);
  // Texte blanc ou noir sur la couleur : celui qui contraste le plus.
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
  const lum = .2126 * r + .7152 * g + .0722 * b;
  h.style.setProperty("--sur", 1.05 / (lum + .05) >= 4 ? "#fff" : "#16211e");
  $("meta[name=theme-color]").content = c;
}

// ---------- Dates ----------
// Prochaine occurrence d'une date "AAAA-MM-JJ" ; chaque année si besoin.
const aujourdhui = () => new Date(new Date().setHours(0, 0, 0, 0));
function prochaine(item) {
  const [a, m, j] = item.date.split("-").map(Number);
  const ce = aujourdhui();
  if (!item.annuel) return new Date(a, m - 1, j);
  // 29 février : fêté le 28 les années sans 29.
  const dans = (an) => new Date(an, m - 1, Math.min(j, new Date(an, m, 0).getDate()));
  const d = dans(ce.getFullYear());
  return d < ce ? dans(ce.getFullYear() + 1) : d;
}
const joursAvant = (item) => Math.round((prochaine(item) - aujourdhui()) / 864e5);
const dansCombien = (n) => (n === 0 ? "aujourd'hui" : n === 1 ? "demain" : n === -1 ? "hier" : n > 0 ? `${n} jours` : `il y a ${-n} j`);
const dateLongue = (d) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

// ---------- Formule 1 ----------
const jourDe = (c) => new Date(new Date(c.depart).setHours(0, 0, 0, 0));
const joursCourse = (c) => Math.round((jourDe(c) - aujourdhui()) / 864e5);
const departCourse = (c) => dateLongue(new Date(c.depart)) + " à " + new Date(c.depart).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
// Une course reste "la prochaine" jusqu'à la fin de sa journée.
const prochaineCourse = () => COURSES.find((c) => joursCourse(c) >= 0);
const avisCourse = (rub, c) => elements.find((e) => e.rub === rub.id && e.gp === c.id);

// ---------- Collections ----------
const etatsDe = (rub) => (rub.etats?.length ? rub.etats : ["J'en rêve", "Je l'ai"]);
const etatDe = (rub, item) => Math.min(item.etat || 0, etatsDe(rub).length - 1);
let etatChoisi = null;   // étape affichée dans la collection ouverte (null = tout)

// ---------- Fiches ----------
function ouvrirFiche(titre, corps, valider) {
  const d = $("#fiche"), f = d.querySelector("form");
  f.replaceChildren(el("h2", { textContent: titre, tabIndex: -1, autofocus: true }), ...corps.filter(Boolean));
  f.onsubmit = (e) => { e.preventDefault(); if (valider?.() !== false) d.close(); };
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
$("#fiche").addEventListener("click", (e) => {
  // Toucher à côté ferme la fiche, sauf si on est en train d'écrire.
  if (e.target === e.currentTarget && !e.currentTarget.querySelector("input, textarea")) e.currentTarget.close();
});
const actions = (texte = "Enregistrer") => el("div", { className: "actions" }, bouton("Annuler", () => $("#fiche").close()), el("button", { className: "principal", textContent: texte }));
function confirmer(titre, texte, oui, faire) {
  ouvrirFiche(titre, [el("p", { textContent: texte }), el("div", { className: "actions" }, bouton("Garder", () => $("#fiche").close()), el("button", { className: "danger", textContent: oui }))], faire);
}
const champ = (nom, attrs, tag = "input") => { const saisie = el(tag, attrs); return [el("label", {}, nom, saisie), saisie]; };
// Rangée de choix : un seul allumé.
function choix(classe, options, actuel, faire, contenu) {
  const boite = el("div", { className: classe });
  const dessiner = () => boite.replaceChildren(...options.map((o) => {
    const b = bouton("", () => { actuel = o[0]; dessiner(); faire(o[0]); }, o[0] === actuel ? "on" : "");
    b.ariaPressed = String(o[0] === actuel);
    b.append(...(contenu ? contenu(o) : [o[1]]));
    return b;
  }));
  dessiner();
  return boite;
}

// Cinq étoiles à toucher ; retoucher la même enlève la note.
function choixNote(depart = 0) {
  const boite = el("div", { className: "choix-note" });
  boite.note = depart;
  const dessiner = () => boite.replaceChildren(...[1, 2, 3, 4, 5].map((n) => {
    const b = bouton("★", () => { boite.note = boite.note === n ? 0 : n; dessiner(); }, n <= boite.note ? "on" : "");
    b.ariaLabel = `${n} sur 5`; b.ariaPressed = String(n <= boite.note); return b;
  }));
  dessiner();
  return boite;
}

function ficheCourse(rub, c) {
  const a = avisCourse(rub, c);
  const note = choixNote(a?.note);
  const [lTexte, texte] = champ("Ce que tu veux retenir", { value: a?.texte || "", rows: 4, maxLength: 20000, placeholder: "Le podium, le dépassement du jour, ton pronostic…" }, "textarea");
  ouvrirFiche(`${c.drapeau} ${c.nom}`, [
    el("p", { className: "sous", textContent: `${c.circuit}. Départ ${departCourse(c)}${c.sprint ? ". Week-end avec course sprint" : ""}.` }),
    el("div", { className: "groupe" }, "Ta note pour la course", note), lTexte, actions(),
  ], () => {
    const v = { note: note.note, texte: texte.value.trim() };
    if (a) ecrire(store.modifier(moi.uid, a.id, v));
    else if (v.note || v.texte) ecrire(store.ajouter(moi.uid, { ...v, rub: rub.id, gp: c.id, cree: Date.now() }));
  });
}

// Ajouter un dessin : la toile de l'app, ou une photo.
function ficheAjoutDessin(rub) {
  const garder = (d) => { ecrire(store.ajouterDessin(moi.uid, { titre: "", mini: d.mini, rub: rub.id, cree: Date.now() }, d.image)); toast("Dessin gardé."); };
  const fichier = el("input", { type: "file", accept: "image/*", hidden: true });
  fichier.addEventListener("change", async () => {
    if (!fichier.files[0]) return;
    $("#fiche").close();
    try { garder(await dessin.depuisPhoto(fichier.files[0])); } catch { toast("Cette image ne s'ouvre pas."); }
  });
  ouvrirFiche("Ajouter un dessin", [
    bouton(dessin.enCours() ? "Reprendre mon dessin" : "Dessiner", () => { $("#fiche").close(); dessin.ouvrir(garder); }, "principal"),
    bouton("Choisir une photo", () => fichier.click()), fichier, bouton("Annuler", () => $("#fiche").close(), "discret"),
  ]);
}
function ficheDessin(item) {
  const img = el("img", { className: "grand-dessin", src: item.mini, alt: item.titre || "Dessin" });
  const [lTitre, titre] = champ("Titre", { value: item.titre || "", maxLength: 100 });
  store.lireImage(moi.uid, item.id).then((src) => { if (src) img.src = src; }).catch(() => toast("Image en petit : la grande se charge avec du réseau."));
  ouvrirFiche(item.titre || "Dessin", [img, lTitre, actions(),
    bouton("Supprimer", () => confirmer("Supprimer ce dessin ?", "Il sera effacé pour de bon.", "Supprimer", () => { ecrire(store.supprimerDessin(moi.uid, item.id)); }), "discret danger"),
  ], () => { ecrire(store.modifier(moi.uid, item.id, { titre: titre.value.trim() })); });
}

// ---------- Lego ----------
const vignette = (src, repli) => (src ? el("img", { src, alt: "", loading: "lazy" }) : el("span", { className: "sans-image", textContent: repli }));
const detailBoite = (b) => [b.num.replace(/-1$/, ""), b.annee, b.pieces && `${b.pieces} pièces`].filter(Boolean).join(", ");
// Cherche dans le catalogue pendant qu'on tape le nom ou le numéro.
function chercheurLego(titre, liste, choisir) {
  if (!lego.actif) return;
  let minuteur, requete;
  const dire = (textContent) => liste.replaceChildren(el("p", { className: "sous", role: "status", textContent }));
  titre.addEventListener("input", () => {
    clearTimeout(minuteur); requete?.abort();
    const texte = titre.value.trim();
    if (texte.length < 3) return liste.replaceChildren();
    dire("Je cherche…");
    minuteur = setTimeout(async () => {
      requete = new AbortController();
      try {
        const l = await lego.chercher(texte, requete.signal);
        if (!l.length) return dire("Pas trouvé. Essaie en anglais ou avec le numéro, ou garde ce nom.");
        liste.replaceChildren(...l.map((b) => {
          const c = bouton("", () => { titre.value = b.titre; liste.replaceChildren(); choisir(b); }, "trouvee");
          c.append(vignette(b.image, "🧱"), el("span", {}, el("b", { textContent: b.titre }), el("small", { textContent: detailBoite(b) })));
          return c;
        }));
      } catch (e) { if (e.name !== "AbortError") dire(navigator.onLine ? "Le catalogue ne répond pas. Réessaie dans un instant." : "Pas de réseau : je ne peux pas chercher."); }
    }, 600);
  });
}
// Photo, manuel, figurines et autres modèles d'une boîte.
function infosLego(boite, b) {
  const figs = el("div", { className: "groupe" }), modeles = el("div", { className: "groupe" });
  const rangee = (l) => el("div", { className: "rangee-images" }, l);
  const voir = bouton("Autres modèles avec ces pièces", async () => {
    voir.disabled = true;
    try {
      const l = await lego.autresModeles(b.num);
      modeles.replaceChildren(l.length ? "Inventés par des fans, sur Rebrickable" : "Aucun autre modèle connu pour cette boîte.", rangee(l.map((m) => el("a", { href: m.lien, target: "_blank", rel: "noopener" }, vignette(m.image, "🧱"), el("small", { textContent: m.nom })))));
    } catch { voir.disabled = false; toast("Le catalogue ne répond pas."); }
  });
  boite.replaceChildren(
    ...(b.image ? [el("img", { className: "grande-boite", src: b.image, alt: "" })] : []),
    el("p", { className: "sous", textContent: `Boîte ${detailBoite(b)}` }),
    el("a", { className: "bouton", href: lego.lienManuel(b.num), target: "_blank", rel: "noopener", textContent: "Ouvrir le manuel de montage" }), figs, ...(lego.actif ? [voir] : []), modeles);
  if (lego.actif) lego.figurines(b.num).then((l) => { if (l.length) figs.replaceChildren("Figurines", rangee(l.map((f) => el("span", {}, vignette(f.image, "🙂"), el("small", { textContent: (f.nombre > 1 ? f.nombre + " × " : "") + f.nom }))))); }).catch(() => {});
}

function ficheElement(rub, item) {
  const t = rub.type;
  if (t === "dessins") return item ? ficheDessin(item) : ficheAjoutDessin(rub);
  const [lTitre, titre] = champ(TYPES[t].titre, { value: item?.titre || "", maxLength: 200, required: true });
  const [lTexte, texte] = champ(t === "notes" ? "Texte" : "Détails", { value: item?.texte || "", rows: t === "notes" ? 8 : 3, maxLength: 20000 }, "textarea");
  const [lDate, date] = champ("Date", { type: "date", value: item?.date || "", required: t === "dates" });
  const annuel = el("input", { type: "checkbox", checked: item?.annuel ?? true });
  const etoiles = choixNote(item?.note);
  let choisie = item?.lego || null;   // boîte Lego choisie dans le catalogue
  const infos = el("div", { className: "infos-lego" }), trouvees = el("div", { className: "trouvees" });
  if (rub.source === "lego") {
    chercheurLego(titre, trouvees, (b) => { choisie = b; infosLego(infos, b); });
    if (choisie) infosLego(infos, choisie);
    titre.placeholder = lego.actif ? "Nom en anglais, ou numéro de la boîte" : "Nom de la boîte";
    titre.autocomplete = "off";
  }
  let etat = item ? etatDe(rub, item) : etatChoisi || 0;
  // Pour une note, le titre est facultatif si le texte est rempli.
  if (t === "notes") titre.required = false;
  ouvrirFiche(item ? "Modifier" : "Ajouter", [
    lTitre, rub.source === "lego" && trouvees, rub.source === "lego" && infos,
    t === "dates" && lDate,
    t === "dates" && el("label", { className: "bascule" }, "Revient chaque année", annuel),
    t === "collection" && el("div", { className: "groupe" }, "Où ça en est", choix("puces", etatsDe(rub).map((e, i) => [i, e]), etat, (e) => { etat = e; })),
    t === "avis" && el("div", { className: "groupe" }, "Ta note (vide si tu ne l'as pas encore essayé)", etoiles),
    t !== "liste" && lTexte,
    actions(),
    item && bouton("Supprimer", () => confirmer("Supprimer ?", `« ${item.titre || item.texte.slice(0, 60)} » sera effacé pour de bon.`, "Supprimer", () => { ecrire(store.supprimer(moi.uid, item.id)); }), "discret danger"),
  ], () => {
    const v = { titre: titre.value.trim() };
    if (t !== "liste") v.texte = texte.value.trim();
    if (t === "dates") Object.assign(v, { date: date.value, annuel: annuel.checked });
    if (t === "avis") v.note = etoiles.note;
    if (t === "collection") v.etat = etat;
    if (choisie) v.lego = choisie;
    if (!v.titre && !v.texte) { toast("Écris quelque chose d'abord."); return false; }
    ecrire(item ? store.modifier(moi.uid, item.id, v) : store.ajouter(moi.uid, { ...v, rub: rub.id, cree: Date.now() }));
  });
}

// Photos jointes à une demande : 3 au plus, réduites pour tenir dans la fiche. boite.photos = la liste.
function champPhotos(depart = []) {
  const boite = el("div", { className: "groupe" }), rangee = el("div", { className: "photos" });
  const fichier = el("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
  boite.photos = [...depart];
  const dessiner = () => rangee.replaceChildren(...boite.photos.map((src, i) => {
    const x = bouton("✕", () => { boite.photos.splice(i, 1); dessiner(); });
    x.ariaLabel = `Retirer la photo ${i + 1}`;
    return el("span", {}, el("img", { src, alt: `Photo ${i + 1}` }), x);
  }), ...(boite.photos.length < 3 ? [bouton("Ajouter une photo", () => fichier.click())] : []));
  fichier.addEventListener("change", async () => {
    const l = [...fichier.files].slice(0, 3 - boite.photos.length);
    if (fichier.files.length > l.length) toast("Trois photos au maximum.");
    fichier.value = "";
    for (const f of l) try { boite.photos.push(await dessin.photoReduite(f)); } catch { toast("Cette image ne s'ouvre pas."); }
    dessiner();
  });
  dessiner();
  boite.append("Photos d'exemple (3 au plus)", rangee, fichier);
  return boite;
}
const PUBLIC = "Ta demande et ses photos peuvent être lues sans mot de passe, contrairement au reste de l'app : ne mets rien de privé, ni photo de quelqu'un.";

function ficheRubrique(rub) {
  let type = rub?.type || "notes";
  const [lNom, nom] = champ("Nom", { value: rub?.nom || "", maxLength: 40, required: true, placeholder: "Livres, recettes, sport…" });
  const [lEmoji, emoji] = champ("Emoji", { value: rub?.emoji || "⭐", maxLength: 12, required: true });
  const [lEtats, etats] = champ("Les étapes, séparées par des virgules", { value: rub ? etatsDe(rub).join(", ") : "J'en rêve, Je l'ai", maxLength: 200 });
  lEtats.hidden = type !== "collection";
  // « Autre chose » : la rubrique est demandée à Claude et reste en construction en attendant.
  const [lVoulu, voulu] = champ("Explique ce que tu veux y ranger et y faire", { rows: 5, maxLength: 4000, placeholder: "Un carnet de recettes avec la photo du plat et le temps de cuisson…" }, "textarea");
  const photos = champPhotos();
  const demande = el("div", { className: "bloc-demande", hidden: true }, lVoulu, photos, el("p", { className: "sous", textContent: PUBLIC }));
  const n = rub ? elements.filter((e) => e.rub === rub.id).length : 0;
  ouvrirFiche(rub ? "Modifier la rubrique" : "Nouvelle rubrique", [
    el("div", { className: "nom-emoji" }, lEmoji, lNom),
    choix("emojis", EMOJIS.map((e) => [e, e]), emoji.value, (e) => { emoji.value = e; }),
    // Le genre ne change plus après la création : les éléments déjà rangés n'auraient plus les bons champs.
    !rub && el("div", { className: "groupe" }, "On y range quoi ?", choix("types", [...Object.entries(TYPES), ["chantier", { nom: "Autre chose", aide: "Décris ta rubrique, on la construit pour toi" }]], type, (t) => {
      type = t; demande.hidden = t !== "chantier"; lEtats.hidden = t !== "collection";
      if (t === "chantier") demande.scrollIntoView({ block: "nearest" });
    }, ([, t]) => [t.nom, el("small", { textContent: t.aide })])),
    lEtats, !rub && demande,
    actions(rub ? "Enregistrer" : "Créer"),
    rub && bouton("Supprimer la rubrique", () => confirmer(`Supprimer « ${rub.nom} » ?`, n ? `Ce qu'elle contient (${pluriel(n, "élément")}) sera effacé pour de bon.` : rub.type === "chantier" ? "La demande sera retirée aussi." : "Elle est vide.", "Supprimer", () => {
      for (const e of elements.filter((x) => x.rub === rub.id)) ecrire((rub.type === "dessins" ? store.supprimerDessin : store.supprimer)(moi.uid, e.id));
      for (const d of demandes.filter((x) => x.rubrique === rub.id)) ecrire(store.supprimerDemande(d.id));
      regler({ rubriques: reglages.rubriques.filter((r) => r.id !== rub.id) });
    }), "discret danger"),
  ], () => {
    const v = { nom: nom.value.trim(), emoji: emoji.value.trim() };
    if (!v.nom || !v.emoji) { toast("Il faut un nom et un emoji."); return false; }
    if (type === "collection") v.etats = etats.value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6);
    if (rub) return regler({ rubriques: reglages.rubriques.map((r) => (r.id === rub.id ? { ...r, ...v } : r)) });
    const id = "r" + Date.now().toString(36), t = TYPES[type];
    if (type === "chantier") {
      if (!voulu.value.trim()) { toast("Explique ce que tu veux dans cette rubrique."); return false; }
      ecrire(store.envoyerDemande({ titre: "Nouvelle rubrique : " + v.nom, texte: voulu.value.trim(), photos: photos.photos, rubrique: id, cree: Date.now() }));
    }
    if (t?.source) Object.assign(v, { source: t.source, etats: t.etats.split(", ") });
    regler({ rubriques: [...reglages.rubriques, { id, ...v, type: t?.base || type }] });
    aller(id);
  });
}

function ficheDemande(d) {
  const [lTitre, titre] = champ("Ton idée en quelques mots", { value: d?.titre || "", maxLength: 120, required: true, placeholder: "Un suivi de mes lectures" });
  const [lTexte, texte] = champ("Explique comme tu veux", { value: d?.texte || "", rows: 6, maxLength: 4000, placeholder: "À quoi ça sert, où tu le verrais, à quoi ça ressemble…" }, "textarea");
  const photos = champPhotos(d?.photos);
  ouvrirFiche(d ? "Modifier ta demande" : "Nouvelle demande", [
    lTitre, lTexte, photos,
    el("p", { className: "sous", textContent: PUBLIC }),
    actions(d ? "Enregistrer" : "Envoyer"),
    d && bouton("Retirer cette demande", () => {
      ecrire(store.supprimerDemande(d.id)); $("#fiche").close();
      if (d.rubrique) regler({ rubriques: reglages.rubriques.filter((r) => r.id !== d.rubrique || r.type !== "chantier") });
    }, "discret danger"),
    d?.rubrique && el("p", { className: "sous", textContent: "La retirer enlève aussi la rubrique en construction." }),
  ], () => {
    const v = { titre: titre.value.trim(), texte: texte.value.trim(), photos: photos.photos };
    if (!v.titre) { toast("Donne un titre à ton idée."); return false; }
    ecrire(d ? store.modifierDemande(d.id, v) : store.envoyerDemande({ ...v, cree: Date.now() }));
    if (!d) toast("C'est noté !");
  });
}

// ---------- Pages ----------
// Le bouton retour d'Android ramène à l'accueil au lieu de fermer l'app.
function aller(p) {
  if (p === page) return scrollTo(0, 0);
  if (p === "accueil" && history.state?.page) return history.back();
  history[history.state?.page ? "replaceState" : "pushState"]({ page: p }, "");
  montrerPage(p);
}
function montrerPage(p) { page = p; etatChoisi = null; scrollTo(0, 0); afficher(); }
addEventListener("popstate", (e) => reglages && montrerPage(e.state?.page || "accueil"));
history.replaceState(null, "");
const vide = (emoji, titre, texte) => el("div", { className: "vide" }, el("span", { className: "emoji", textContent: emoji }), el("h2", { textContent: titre }), el("p", { textContent: texte }));

function carte(rub, item) {
  const ouvrir = () => ficheElement(rub, item);
  if (rub.type === "liste") {
    const coche = bouton("", () => ecrire(store.modifier(moi.uid, item.id, { fait: !item.fait })), "case");
    coche.append(el("i", { textContent: "✓" }));
    coche.ariaLabel = (item.fait ? "Décocher " : "Cocher ") + item.titre;
    return el("div", { className: "carte ligne" + (item.fait ? " faite" : "") }, coche, bouton(item.titre, ouvrir, "titre"));
  }
  const c = el("button", { type: "button", className: "carte" + (item.lego ? " boite" : ""), onclick: ouvrir });
  if (item.lego) c.append(vignette(item.lego.image, "🧱"));
  if (item.titre) c.append(el("b", { textContent: item.titre }));
  if (rub.type === "dates") {
    const n = joursAvant(item);
    c.classList.add("date"); if (n < 0) c.classList.add("passee");
    c.append(el("span", { className: "sous", textContent: dateLongue(prochaine(item)) }), el("span", { className: "jours", textContent: dansCombien(n) }));
  }
  if (rub.type === "collection") c.append(el("span", { className: "etat", textContent: etatsDe(rub)[etatDe(rub, item)] }));
  if (rub.type === "avis") c.append(item.note ? el("span", { className: "etoiles", textContent: "★".repeat(item.note) + "☆".repeat(5 - item.note), ariaLabel: `${item.note} sur 5` }) : el("span", { className: "sous", textContent: "À essayer" }));
  if (item.lego) c.append(el("span", { className: "sous", textContent: detailBoite(item.lego) }));
  if (item.texte) c.append(el("span", { className: "sous", textContent: item.texte }));
  return c;
}
function corpsRubrique(rub) {
  const l = elements.filter((e) => e.rub === rub.id);
  if (rub.type === "chantier") {
    const d = demandes.find((x) => x.rubrique === rub.id);
    return [el("div", { className: "panneau" }, el("span", { className: "emoji", textContent: "🚧" }), el("h2", { textContent: "En cours de construction" }), el("p", { textContent: "Ta demande est envoyée. La rubrique s'ouvrira ici toute seule quand elle sera prête." })),
      d && el("button", { type: "button", className: "carte", onclick: () => ficheDemande(d) }, el("b", { textContent: "Ta demande" }), el("span", { className: "sous", textContent: d.texte }), d.photos?.length && el("span", { className: "photos" }, d.photos.map((src) => el("img", { src, alt: "" }))))].filter(Boolean);
  }
  if (rub.type === "f1") return COURSES.map((c) => {
    const n = joursCourse(c), a = avisCourse(rub, c);
    return el("button", { type: "button", className: "carte date" + (n < 0 && !a ? " passee" : "") + (c === prochaineCourse() ? " depart" : ""), onclick: () => ficheCourse(rub, c) },
      el("b", { textContent: `${c.drapeau} ${c.nom}` }), el("span", { className: "sous", textContent: `${c.circuit}, ${departCourse(c)}` }),
      el("span", { className: "jours", textContent: a?.note ? "★".repeat(a.note) : n < 0 ? "à noter" : dansCombien(n) }));
  });
  if (!l.length) return [vide(rub.emoji, "Rien pour l'instant", TYPES[rub.type].vide)];
  l.sort(TRIS[rub.type]);
  if (rub.type === "dessins") return [el("div", { className: "galerie" }, l.map((i) => el("button", { type: "button", ariaLabel: i.titre || "Dessin", onclick: () => ficheDessin(i) }, el("img", { src: i.mini, alt: "" }), i.titre && el("span", { textContent: i.titre }))))];
  if (rub.type !== "collection") return l.map((i) => carte(rub, i));
  const vus = l.filter((i) => etatChoisi === null || etatDe(rub, i) === etatChoisi);
  return [choix("puces", [[null, `Tout ${l.length}`], ...etatsDe(rub).map((e, i) => [i, `${e} ${l.filter((x) => etatDe(rub, x) === i).length}`])], etatChoisi, (e) => { etatChoisi = e; afficher(); }),
    ...(vus.length ? vus.map((i) => carte(rub, i)) : [el("p", { className: "sous", textContent: "Rien à cette étape." })])];
}
const TRIS = {
  collection: (a, b) => b.cree - a.cree,
  dessins: (a, b) => b.cree - a.cree,
  notes: (a, b) => b.cree - a.cree,
  liste: (a, b) => !!a.fait - !!b.fait || b.cree - a.cree,
  avis: (a, b) => (b.note || 0) - (a.note || 0) || b.cree - a.cree,
  // Les prochaines d'abord, les passées à la fin.
  dates: (a, b) => (joursAvant(a) < 0) - (joursAvant(b) < 0) || Math.abs(joursAvant(a)) - Math.abs(joursAvant(b)),
};

function pageAccueil() {
  const rubs = reglages.rubriques;
  const idsDates = rubs.filter((r) => r.type === "dates").map((r) => r.id);
  // Ce qui arrive en premier : une date à toi ou le prochain Grand Prix.
  const suivants = elements.filter((e) => idsDates.includes(e.rub) && joursAvant(e) >= 0).map((e) => ({ rub: e.rub, titre: e.titre, n: joursAvant(e), quand: dateLongue(prochaine(e)) }));
  const gp = prochaineCourse(), rubF1 = rubs.find((r) => r.type === "f1");
  if (gp && rubF1) suivants.push({ rub: rubF1.id, titre: `Grand Prix : ${gp.nom}`, n: joursCourse(gp), quand: departCourse(gp) });
  const suivant = suivants.sort((a, b) => a.n - b.n)[0];
  const resume = (r) => {
    const l = elements.filter((e) => e.rub === r.id);
    if (r.type === "f1") return `${COURSES.filter((c) => joursCourse(c) >= 0).length} courses à venir`;
    if (r.type === "chantier") return "bientôt prête";
    if (!l.length) return "vide";
    if (r.type !== "liste") return pluriel(l.length, "élément");
    const reste = l.filter((e) => !e.fait).length;
    return reste ? `${reste} à cocher` : "tout est coché";
  };
  return [
    suivant && el("button", { type: "button", className: "prochain", onclick: () => aller(suivant.rub) },
      el("span", { className: "jours", textContent: dansCombien(suivant.n) }),
      el("span", {}, el("b", { textContent: suivant.titre }), el("div", { className: "sous", textContent: suivant.quand }))),
    el("div", { className: "tuiles" },
      rubs.map((r, i) => {
        const t = el("button", { type: "button", className: "tuile", onclick: () => aller(r.id) },
          el("span", { className: "emoji", textContent: r.emoji }), el("b", { textContent: r.nom }), el("span", { className: "sous", textContent: resume(r) }));
        if (r.type === "chantier") { t.classList.add("chantier"); t.append(el("span", { className: "ruban", textContent: "En construction", ariaHidden: "true" })); }
        t.style.setProperty("--dose", [46, 24, 24, 46][i % 4] + "%");
        return t;
      }),
      el("button", { type: "button", className: "tuile neuve", onclick: () => ficheRubrique() }, el("span", { className: "emoji", textContent: "+" }), el("b", { textContent: "Nouvelle rubrique" }))),
  ];
}

function pageDemandes() {
  const l = [...demandes].sort((a, b) => b.cree - a.cree);
  return [
    bouton("Demander quelque chose", () => ficheDemande(), "principal"),
    el("h2", { textContent: "En attente" }),
    erreurDemandes ? el("p", { className: "sous", textContent: "Les demandes ne se chargent pas pour l'instant." })
      : l.length ? l.map((d) => el("button", { type: "button", className: "carte", onclick: () => ficheDemande(d) }, el("b", { textContent: d.titre }), d.texte && el("span", { className: "sous", textContent: d.texte }), d.photos?.length && el("span", { className: "photos" }, d.photos.map((src) => el("img", { src, alt: "" })))))
      : el("p", { className: "sous", textContent: "Rien en attente. Une nouvelle rubrique, un autre look, un bouton qui manque : tout se demande." }),
    el("h2", { textContent: "Déjà fait" }),
    NOUVEAUTES.map((n) => el("div", { className: "carte" }, el("b", { textContent: n.titre }), el("span", { className: "sous", textContent: n.texte }))),
  ].flat();
}

function blocCouleurs() {
  const boite = el("div", { className: "couleurs" });
  const dessiner = () => {
    const c = reglages.couleur;
    const libre = el("input", { type: "color", value: c, ariaLabel: "Choisir une autre couleur" });
    libre.addEventListener("input", () => { reglages = { ...reglages, couleur: libre.value }; appliquerStyle(); });
    libre.addEventListener("change", () => regler({ couleur: libre.value }));
    boite.replaceChildren(...COULEURS.map(([nom, v]) => {
      const b = bouton("", () => { regler({ couleur: v }); dessiner(); }, v === c ? "on" : "");
      b.style.background = v; b.ariaLabel = nom; b.ariaPressed = String(v === c); return b;
    }), el("span", { className: "libre" + (COULEURS.some(([, v]) => v === c) ? "" : " on") }, libre));
  };
  dessiner();
  return el("div", { className: "groupe" }, "Couleur (la dernière case : celle que tu veux)", boite);
}

function pageStyle() {
  const [lNom, nom] = champ("Titre en haut de l'accueil", { value: reglages.nom, maxLength: 40 });
  nom.addEventListener("change", () => regler({ nom: nom.value.trim() || DEPART.nom }));
  const [lPhrase, phrase] = champ("Petite phrase dessous (sinon, la date)", { value: reglages.phrase, maxLength: 100 });
  phrase.addEventListener("change", () => regler({ phrase: phrase.value.trim() }));
  const rubs = reglages.rubriques;
  const bouger = (i, pas) => { const l = [...rubs]; [l[i], l[i + pas]] = [l[i + pas], l[i]]; regler({ rubriques: l }); };
  return [
    el("div", { className: "bloc" }, blocCouleurs(),
      el("div", { className: "groupe" }, "Fond", choix("puces", MODES, reglages.mode, (mode) => regler({ mode }))),
      el("div", { className: "groupe" }, "Écriture", choix("puces", POLICES, reglages.police, (police) => regler({ police })))),
    el("div", { className: "bloc" }, lNom, lPhrase),
    el("h2", { textContent: "Tes rubriques" }),
    el("div", { className: "bloc" }, rubs.map((r, i) => {
      const [haut, bas, mod] = [bouton("↑", () => bouger(i, -1)), bouton("↓", () => bouger(i, 1)), bouton("✎", () => ficheRubrique(r))];
      haut.disabled = i === 0; bas.disabled = i === rubs.length - 1;
      haut.ariaLabel = `Monter ${r.nom}`; bas.ariaLabel = `Descendre ${r.nom}`; mod.ariaLabel = `Modifier ${r.nom}`;
      return el("div", { className: "ordre" }, el("span", { textContent: `${r.emoji} ${r.nom}` }), haut, bas, mod);
    }), bouton("Nouvelle rubrique", () => ficheRubrique(), "principal")),
    el("h2", { textContent: "Ton compte" }),
    el("div", { className: "bloc" }, el("p", { className: "sous", textContent: moi.email }), bouton("Changer de mot de passe", ficheMdp),
      bouton("Se déconnecter", () => confirmer("Se déconnecter ?", "Il faudra ton email et ton mot de passe pour revenir. Rien n'est effacé.", "Se déconnecter", () => { store.deconnecter(); }))),
  ];
}

function ficheMdp() {
  const [lA, ancien] = champ("Mot de passe actuel", { type: "password", autocomplete: "current-password", required: true });
  const [lN, nouveau] = champ("Nouveau mot de passe (6 caractères minimum)", { type: "password", autocomplete: "new-password", minLength: 6, required: true });
  ouvrirFiche("Changer de mot de passe", [lA, lN, actions("Changer")], () => {
    store.changerMdp(ancien.value, nouveau.value)
      .then(() => { $("#fiche").close(); toast("Mot de passe changé."); })
      .catch((e) => toast(messageErreur(e)));
    return false;   // la fiche reste ouverte jusqu'à la réponse
  });
}

function afficher() {
  if (!reglages) return;
  const rub = reglages.rubriques.find((r) => r.id === page);
  if (!rub && !["accueil", "demandes", "style"].includes(page)) page = "accueil";
  const titre = (t, p) => [el("h1", { textContent: t }), p && el("p", { textContent: p })].filter(Boolean);
  let haut, corps;
  if (rub) {
    haut = [el("div", { className: "rangee" }, bouton("‹ Accueil", () => aller("accueil")), bouton("Modifier", () => ficheRubrique(rub))), ...titre(`${rub.emoji} ${rub.nom}`)];
    corps = corpsRubrique(rub);
  } else if (page === "demandes") { haut = titre("Demandes", "Dis ce que tu veux changer, on s'en occupe."); corps = pageDemandes(); }
  else if (page === "style") { haut = titre("Style", "Ton app, tes goûts."); corps = pageStyle(); }
  else { haut = titre(reglages.nom, reglages.phrase || dateLongue(new Date())); corps = pageAccueil(); }
  $("#haut").replaceChildren(...haut);
  $("#page").replaceChildren(...corps.filter(Boolean));
  $("#plus").hidden = !rub || ["f1", "chantier"].includes(rub.type);
  $("#plus").onclick = () => ficheElement(rub);
  $("#barre").replaceChildren(...[["demandes", "💬", "Demandes"], ["accueil", "🏠", "Accueil"], ["style", "🎨", "Style"]].map(([p, e, nom]) => {
    const actif = page === p || (p === "accueil" && !!rub);
    const b = el("button", { type: "button", className: actif ? "actif" : "", onclick: () => aller(p) }, el("span", { textContent: e }), nom);
    if (actif) b.ariaCurrent = "page";
    return b;
  }));
}
// Données reçues : on ne redessine pas la page Style pendant qu'on y écrit.
const rafraichir = () => { if (!(page === "style" && $("#page").contains(document.activeElement) && document.activeElement.matches("input"))) afficher(); };

// ---------- Le cadeau ----------
const PAQUET = `<svg viewBox="0 0 200 200" aria-hidden="true">
  <rect x="24" y="84" width="152" height="104" rx="12" fill="#e8483f"/><rect x="86" y="84" width="28" height="104" fill="#ffd45c"/>
  <g class="couvercle"><rect x="14" y="54" width="172" height="38" rx="10" fill="#f4625a"/><rect x="86" y="54" width="28" height="38" fill="#ffe08a"/>
  <path d="M100 54C84 10 36 14 42 38c4 16 40 18 58 16zM100 54c16-44 64-40 58-16-4 16-40 18-58 16z" fill="#ffd45c"/><circle cx="100" cy="50" r="12" fill="#f5b92e"/></g></svg>`;
function confettis() {
  for (let i = 0; i < 70; i++) {
    const c = el("i", { className: "confetti" }), a = Math.random() * 2 * Math.PI, d = 120 + Math.random() * 380;
    const t = ["#ffd45c", "#e8483f", "#fff", "#4fc47f", "#3f8cff"][i % 5];
    c.style.cssText = `left:50%;top:42%;background:${t};--plot:${t};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d + 160}px;--r:${Math.random() * 900}deg`;
    $("#cadeau").append(c);
    setTimeout(() => c.remove(), 2300);
  }
}
function montrerCadeau() {
  const boite = $("#cadeau");
  // Comme un départ de F1 : cinq feux rouges s'allument un par un, puis s'éteignent, et le cadeau s'ouvre.
  const feux = el("div", { className: "feux", ariaHidden: "true" }, [1, 2, 3, 4, 5].map(() => el("i")));
  const titre = el("h1", { textContent: "Un cadeau pour toi" }), texte = el("p", { textContent: "Touche-le pour lancer le départ" });
  const paquet = el("button", { type: "button", className: "paquet", ariaLabel: "Ouvrir le cadeau", innerHTML: PAQUET });
  paquet.onclick = async () => {
    paquet.disabled = true;
    const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
    texte.textContent = "Attends l'extinction des feux…";
    for (const f of feux.children) { await pause(650); f.className = "rouge"; paquet.classList.remove("secoue"); void paquet.offsetWidth; paquet.classList.add("secoue"); }
    await pause(1100);
    for (const f of feux.children) f.className = "";
    texte.textContent = "C'est parti !";
    paquet.classList.add("ouvert");
    confettis();
    setTimeout(() => boite.replaceChildren(
      el("h1", { className: "apparait", textContent: MOT.titre }), el("p", { className: "apparait", textContent: MOT.texte }), el("p", { className: "apparait", textContent: MOT.signe }),
      bouton("Choisir ma couleur", () => { boite.hidden = true; regler({ cadeauOuvert: true }); aller("style"); }, "principal apparait"),
    ), 1100);
  };
  boite.replaceChildren(titre, feux, paquet, texte);
  boite.hidden = false;
}

// ---------- Connexion et démarrage ----------
function messageErreur(e) {
  return { "auth/invalid-credential": "Email ou mot de passe incorrect.", "auth/wrong-password": "Mot de passe incorrect.", "auth/user-not-found": "Aucun compte avec cet email.",
    "auth/invalid-email": "Cet email n'est pas valide.", "auth/too-many-requests": "Trop d'essais. Attends quelques minutes.", "auth/network-request-failed": "Pas de réseau.",
    "auth/weak-password": "Ce mot de passe est trop court." }[e.code] || "Ça n'a pas marché (" + (e.code || e.message) + ").";
}
$("#connexion").onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target, b = f.querySelector(".principal");
  b.disabled = true;
  try { await store.connecter(f.email.value.trim(), f.mdp.value); f.mdp.value = ""; } catch (err) { toast(messageErreur(err)); }
  b.disabled = false;
};
$("#oublie").onclick = () => {
  const email = $("#connexion").email.value.trim();
  if (!email) return toast("Écris d'abord ton email au-dessus.");
  store.mdpOublie(email).then(() => toast("Si ce compte existe, un email vient de partir. Regarde aussi les indésirables."), (e) => toast(messageErreur(e)));
};

const montrer = (id) => { for (const i of ["attente", "connexion", "app"]) $("#" + i).hidden = i !== id; };
const attendre = (texte) => { $("#attente").textContent = texte; montrer("attente"); };

store.surConnexion((u) => {
  arrets.forEach((f) => f());
  arrets = []; moi = u; reglages = null; elements = []; demandes = []; page = "accueil"; erreurDemandes = false;
  $("#cadeau").hidden = true;
  if ($("#fiche").open) $("#fiche").close();
  if (!u) return montrer("connexion");
  $("#toast").hidden = true;
  attendre("Chargement…");
  let recu = "", premier = true;
  // Accès refusé : on montre quel compte est connecté (son code sert à compléter firestore.rules), et on peut en changer.
  const refus = (e) => {
    const refuse = e.code === "permission-denied";
    attendre(refuse ? "Ce compte n'a pas accès à l'app." : "Impossible de charger l'app : " + (e.code || e.message));
    $("#attente").append(el("div", { className: "refus" }, refuse && el("p", { textContent: `Connecté avec ${u.email}` }), refuse && el("p", { className: "code", textContent: u.uid }),
      bouton("Réessayer", () => location.reload(), "principal"), bouton("Changer de compte", () => store.deconnecter())));
  };
  arrets.push(
    store.ecouterReglages(u.uid, (d, cache) => {
      if (!d && cache) { if (premier) attendre("Pas de réseau. Reconnecte-toi à Internet pour la première ouverture."); return; }
      const texte = JSON.stringify(d);
      if (!premier && texte === recu) return;
      recu = texte;
      reglages = { ...DEPART, ...d };
      // Une rubrique demandée et maintenant construite remplace sa tuile « en construction ».
      reglages.rubriques = reglages.rubriques.map((x) => (x.type === "chantier" && CONSTRUITES[x.id] ? { ...x, ...CONSTRUITES[x.id] } : x));
      appliquerStyle();
      montrer("app");
      if (premier && (!reglages.cadeauOuvert || new URLSearchParams(location.search).has("cadeau"))) montrerCadeau();
      premier = false;
      rafraichir();
    }, refus),
    store.ecouterElements(u.uid, (l) => { elements = l; rafraichir(); }, refus),
    store.ecouterDemandes((l) => { demandes = l; rafraichir(); }, () => { erreurDemandes = true; rafraichir(); }),
  );
});

// Les jours restants changent à minuit : on redessine au retour sur l'app.
document.addEventListener("visibilitychange", () => { if (!document.hidden && reglages) rafraichir(); });

// Hors ligne + mises à jour : nouvelle version reçue = rechargement, sauf pendant une saisie.
if ("serviceWorker" in navigator) {
  const dejaLa = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js");
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!dejaLa) return;
    if ($("#fiche").open) $("#fiche").addEventListener("close", () => setTimeout(() => location.reload(), 500), { once: true });
    else location.reload();
  });
}
