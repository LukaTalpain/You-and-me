// Onglet Cadeaux : des personnes, et pour chacune une liste d'idées.
// Collections Firestore : "personnes" et "idees" (voir firestore.rules).
import * as store from "./store.js";

let c = null;            // outils fournis par app.js (el, avatar, ouvrirFeuille…)
let personnes = [];
let idees = [];
let ouverte = null;      // id de la personne affichée, ou null pour la grille
let vueAchetes = false;  // false = idées à offrir, true = déjà achetées

export const init = (outils) => { c = outils; };
export const setPersonnes = (l) => { personnes = l; };
export const setIdees = (l) => { idees = l; };
export const lesIdees = () => idees;
export const fermerPersonne = () => { ouverte = null; vueAchetes = false; };
export const personneOuverte = () => personnes.find((p) => p.id === ouverte) || null;

const EMOJIS_PERSONNE = ["🌸", "💖", "🎮", "☕", "🐶", "🐱", "⚽", "🎨", "📚", "🎸", "👶", "👵", "👴", "🌟"];
const EMOJIS_IDEE = ["🎁", "💄", "🧣", "📚", "🌷", "🍫", "🎟️", "✈️", "👕", "💍", "🎮", "🍷", "🕯️", "🎧"];
const BUDGETS = ["< 20 €", "20–50 €", "50–100 €", "100 € +"];
const OCCASIONS = ["Anniversaire", "Noël", "Fête des mères", "Fête des pères", "Saint-Valentin", "Autre"];
const FONDS = ["#ffe3e8", "#e6ecff", "#fff1d6", "#e3f6ea", "#efe6ff", "#ffe9dc"];
const hache = (t) => [...(t || "")].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7);

// Prochaine date de l'occasion : « dans 12 j » ou « le 22 déc. ».
function prochaine(p) {
  let mmjj = p.date ? p.date.slice(5) : (p.occasion === "Noël" ? "12-25" : "");
  if (!mmjj) return "";
  const auj = new Date(); auj.setHours(0, 0, 0, 0);
  const [m, j] = mmjj.split("-").map(Number);
  let d = new Date(auj.getFullYear(), m - 1, j);
  if (d < auj) d = new Date(auj.getFullYear() + 1, m - 1, j);
  const jours = Math.round((d - auj) / 864e5);
  if (jours === 0) return "aujourd'hui !";
  if (jours <= 60) return `dans ${jours} j`;
  return "le " + d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
const ICONES_OCC = { "Noël": "🎄", "Anniversaire": "🎂", "Saint-Valentin": "❤️", "Fête des mères": "💐", "Fête des pères": "👔" };
const icone = (p) => ICONES_OCC[p.occasion] || "🎉";
const etiquette = (p) => {
  const quand = prochaine(p);
  if (!p.occasion && !quand) return "";
  const nom = p.occasion === "Anniversaire" ? "Anniv" : (p.occasion || "");
  return `${icone(p)} ${nom}${quand ? " " + quand : ""}`.trim();
};

const ideesDe = (id) => idees.filter((i) => i.personne === id);

// ---------- Affichage ----------
export function afficher(liste, animer) {
  const { el } = c;
  liste.classList.toggle("anim", animer);
  const p = personneOuverte();
  if (!p) { ouverte = null; return grille(liste); }

  const toutes = ideesDe(p.id).sort((a, b) => (b.envie || 0) - (a.envie || 0) || b.cree - a.cree);
  const aOffrir = toutes.filter((i) => !i.achete), achetees = toutes.filter((i) => i.achete);
  const montrees = vueAchetes ? achetees : aOffrir;

  const hero = el("div", { className: "hero" },
    el("span", { className: "pastille", textContent: p.emoji || "🎁", style: `background:${FONDS[hache(p.nom) % FONDS.length]}` }),
    el("h2", { textContent: p.nom }));
  const et = etiquette(p);
  if (et) hero.append(el("span", { className: "occasion", textContent: et }));

  const seg = el("div", { className: "filtres deux", style: `--pos:${vueAchetes ? 1 : 0}` },
    ...[["Idées", aOffrir.length, false], ["Achetées", achetees.length, true]].map(([nom, n, v]) =>
      el("button", { type: "button", className: v === vueAchetes ? "actif" : "", onclick: () => { vueAchetes = v; c.rafraichir(true); } },
        nom, el("span", { className: "compte", textContent: n }))));

  const contenu = montrees.length ? montrees.map(carteIdee)
    : [el("p", { className: "rien", textContent: vueAchetes ? "Rien d'acheté pour l'instant." : (toutes.length ? "Tout est acheté, bravo !" : `Aucune idée pour ${p.nom}. Ajoutez-en avec le bouton +`) })];
  liste.replaceChildren(hero, seg, ...contenu);
  if (toutes.some((i) => i.secret && i.auteur === c.moi().uid))
    liste.append(el("p", { className: "astuce-secret", textContent: "🔒 Les idées secrètes ne sont visibles que par toi." }));
}

function grille(liste) {
  const { el } = c;
  if (!personnes.length) {
    liste.replaceChildren(el("div", { className: "vide" }, c.dessin(c.DESSIN_CADEAU),
      el("b", { textContent: "Pas encore d'idées cadeaux" }),
      el("p", { textContent: "Ajoutez les gens à qui vous offrez des cadeaux, puis notez les idées dès qu'elles vous viennent." }),
      el("button", { type: "button", className: "principal", textContent: "Ajouter une personne", onclick: () => fichePersonne() })));
    return;
  }
  const tri = [...personnes].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const cartes = tri.map((p) => {
    const lui = ideesDe(p.id).filter((i) => !i.achete);
    const b = el("button", { type: "button", className: "carte personne", onclick: () => { ouverte = p.id; vueAchetes = false; scrollTo(0, 0); c.rafraichir(true); } },
      el("span", { className: "pastille", textContent: p.emoji || "🎁", style: `background:${FONDS[hache(p.nom) % FONDS.length]}` }),
      el("b", { textContent: p.nom }),
      el("span", { className: "sous", textContent: lui.length ? `${lui.length} idée${lui.length > 1 ? "s" : ""}` : "aucune idée" }));
    const et = etiquette(p);
    if (et) b.append(el("span", { className: "occasion", textContent: et }));
    if (c.estNouveau(p) || ideesDe(p.id).some(c.estNouveau)) {
      b.classList.add("nouvelle");
      b.append(el("span", { className: "nouveau", textContent: "nouveau" }));
    }
    return b;
  });
  cartes.push(el("button", { type: "button", className: "carte personne ajout", textContent: "+ Nouvelle personne", onclick: () => fichePersonne() }));
  liste.replaceChildren(el("div", { className: "grille" }, ...cartes));
}

function carteIdee(i) {
  const { el } = c;
  const carte = el("div", { className: "carte idee" + (i.achete ? " achetee" : ""), role: "button", tabIndex: 0, onclick: () => ficheIdee(i) },
    el("span", { className: "emoji", textContent: i.emoji || "🎁" }),
    el("b", { textContent: i.titre }),
    el("span", { className: "prix", textContent: i.prix || (i.budget ? BUDGETS[i.budget - 1] : "") }));
  const meta = el("div", { className: "meta" }, c.avatar(i.auteur));
  if (i.lieu) meta.append(el("span", { textContent: "📍 " + i.lieu }));
  if (i.taille) meta.append(el("span", { textContent: i.taille }));
  if (i.lien && /^https?:\/\//i.test(i.lien)) {
    meta.append(el("a", { href: i.lien, target: "_blank", rel: "noopener", className: "lien", textContent: "🔗 lien", onclick: (e) => e.stopPropagation() }));
  }
  if (i.envie) meta.append(el("span", { className: "coeurs", textContent: "♥".repeat(i.envie) }));
  if (i.secret) meta.append(el("span", { className: "tag secret", textContent: "🔒 secret" }));
  if (i.achete) meta.append(el("span", { className: "tag achete", textContent: "✓ acheté" + (i.achete !== true ? " par " + c.prenom(i.achete) : "") }));
  carte.append(meta);
  if (i.note) carte.append(el("p", { className: "sous note-idee", textContent: i.note }));
  if (c.estNouveau(i)) { carte.classList.add("nouvelle"); carte.append(el("span", { className: "nouveau", textContent: "nouveau" })); }
  return carte;
}

// ---------- Fiches ----------
export function ajouter() { const p = personneOuverte(); p ? ficheIdee(null, p) : fichePersonne(); }
export function modifierPersonne() { const p = personneOuverte(); if (p) fichePersonne(p); }

// Rangée d'emojis + une case où taper n'importe quel emoji.
export function choixEmoji(liste, valeur, grille = false) {
  const { el } = c;
  // La grande case : on peut y taper n'importe quel emoji avec le clavier.
  const saisie = el("input", { className: "emoji-saisie", value: valeur, ariaLabel: "Emoji : touche pour taper le tien",
    autocomplete: "off", autocorrect: "off", spellcheck: false, enterKeyHint: "done" });
  const aide = el("p", { className: "aide-emoji", hidden: true, textContent: "Tape un emoji avec la touche 😀 (ou 🌐) en bas du clavier." });
  const rangee = el("div", { className: "emojis" + (grille ? " grille-emojis" : "") });
  // On ne garde que le dernier emoji tapé (sinon ils s'ajoutent les uns aux autres).
  const dernier = (t) => {
    const morceaux = typeof Intl.Segmenter === "function"
      ? [...new Intl.Segmenter("fr", { granularity: "grapheme" }).segment(t)].map((x) => x.segment) : Array.from(t);
    return (morceaux.filter((x) => x.trim()).pop() || "");
  };
  const dessiner = () => {
    const v = saisie.value;
    const tous = v && !liste.includes(v) ? [v, ...liste] : liste;   // l'emoji perso apparaît en premier
    const plus = el("button", { type: "button", className: "plus-emoji", ariaLabel: "Choisir un autre emoji", textContent: "＋", onclick: () => {
      aide.hidden = false;
      saisie.focus();
      saisie.select();
    } });
    // Le ＋ en premier : la rangée défile sur le côté, il reste toujours visible.
    rangee.replaceChildren(plus, ...tous.map((e) =>
      el("button", { type: "button", textContent: e, className: e === v ? "on" : "", onclick: () => { saisie.value = e; aide.hidden = true; dessiner(); } })));
  };
  saisie.onfocus = () => { saisie.select(); aide.hidden = false; };
  saisie.onblur = () => { aide.hidden = true; if (!saisie.value.trim()) { saisie.value = valeur; dessiner(); } };
  saisie.oninput = () => { saisie.value = dernier(saisie.value); dessiner(); };
  saisie.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); saisie.blur(); } };
  dessiner();
  return { saisie, rangee: el("div", { className: "bloc-emojis" }, rangee, aide) };
}

function interrupteur(libelle, aide, coche) {
  const { el } = c;
  const caseC = el("input", { type: "checkbox", checked: !!coche, className: "switch" });
  return { caseC, ligne: el("label", { className: "bascule" }, el("span", {}, libelle, el("small", { textContent: aide })), caseC) };
}

function fichePersonne(p) {
  const { el } = c;
  const nom = el("input", { value: p?.nom || "", required: true, maxLength: 40, placeholder: "Prénom" });
  const { saisie, rangee } = choixEmoji(EMOJIS_PERSONNE, p?.emoji || "🎁");
  const occ = el("select", {}, el("option", { value: "", textContent: "—" }), ...OCCASIONS.map((o) => el("option", { value: o, textContent: o })));
  occ.value = p?.occasion || "";
  const date = el("input", { type: "date", value: p?.date || "" });
  const contenu = [
    el("h3", { textContent: p ? "Modifier " + p.nom : "Nouvelle personne", tabIndex: -1, autofocus: !!p }),
    el("div", { className: "tete-emoji" }, saisie, el("label", { style: "flex:1" }, "Prénom", nom)),
    el("div", { className: "groupe" }, "Une petite icône", rangee), // div et pas label : bug iPhone
    el("div", { className: "deux-col" }, el("label", {}, "Occasion", occ), el("label", {}, "Date (facultatif)", date)),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
      el("button", { className: "principal", textContent: p ? "Enregistrer" : "Créer" })),
  ];
  if (p) contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer " + p.nom, onclick: async () => {
    const n = ideesDe(p.id).length;
    const ok = await c.demander({ titre: `Supprimer ${p.nom} ?`, texte: n ? `Ses ${n} idée${n > 1 ? "s" : ""} seront supprimées aussi.` : "Pour vous deux.", oui: "Supprimer", non: "Garder" });
    if (!ok) return;
    for (const i of ideesDe(p.id)) c.ecrire(store.supprimer("idees", i.id));
    c.ecrire(store.supprimer("personnes", p.id));
    ouverte = null; c.fermerFiche(); c.rafraichir(true);
  } }));
  c.ouvrirFeuille(contenu, () => {
    const v = { nom: nom.value.trim(), emoji: saisie.value.trim() || "🎁", occasion: occ.value, date: date.value };
    if (!v.nom) return c.toast("Il faut un prénom.");
    if (p) c.ecrire(store.modifier("personnes", p.id, v));
    else c.ecrire(store.creer("personnes", { ...v, cree: Date.now(), auteur: c.moi().uid }));
    c.fermerFiche();
  });
}

function ficheIdee(i, pers) {
  const { el } = c;
  const p = pers || personnes.find((x) => x.id === i.personne);
  const moi = c.moi().uid;
  const peutSecret = !i || i.auteur === moi;
  const { saisie, rangee } = choixEmoji(EMOJIS_IDEE, i?.emoji || "🎁");
  saisie.classList.add("grand");
  const champ = (cle, libelle, attrs = {}) => {
    const s = el(attrs.multi ? "textarea" : "input", { value: i?.[cle] || "", ...attrs });
    if (attrs.multi) s.rows = 2;
    return [s, el("label", {}, libelle, s)];
  };
  const [titre, lTitre] = champ("titre", "Idée", { required: true, maxLength: 80, placeholder: "Écharpe en cachemire" });
  const [prix, lPrix] = champ("prix", "Prix exact", { placeholder: "45 €", maxLength: 20 });
  const [lieu, lLieu] = champ("lieu", "📍 Où l'acheter", { placeholder: "Magasin, ville…", maxLength: 60 });
  const [lien, lLien] = champ("lien", "🔗 Lien", { type: "url", placeholder: "https://…", inputMode: "url" });
  const [taille, lTaille] = champ("taille", "Taille / couleur", { maxLength: 40 });
  const [pour, lPour] = champ("pour", "Pour", { placeholder: p?.occasion || "Noël, anniv…", maxLength: 40 });
  const [note, lNote] = champ("note", "Note", { multi: true, maxLength: 500 });

  let budget = i?.budget || 0;
  const budgets = el("div", { className: "puces" });
  const dessinerB = () => budgets.replaceChildren(...BUDGETS.map((b, n) =>
    el("button", { type: "button", textContent: b, className: budget === n + 1 ? "on" : "", onclick: () => { budget = budget === n + 1 ? 0 : n + 1; dessinerB(); } })));
  dessinerB();

  let envie = i?.envie || 0;
  const coeurs = el("span", { className: "choix-coeurs" });
  const dessinerC = () => coeurs.replaceChildren(...[1, 2, 3].map((n) =>
    el("button", { type: "button", textContent: "♥", className: n <= envie ? "on" : "", ariaLabel: `Envie ${n} sur 3`, onclick: (e) => { e.preventDefault(); envie = envie === n ? 0 : n; dessinerC(); } })));
  dessinerC();

  const secret = interrupteur("🔒 Garder secret", "Visible seulement par toi", i?.secret);
  const achete = interrupteur("🛍️ Déjà acheté", "Passe dans « Achetées »", !!i?.achete);

  const contenu = [
    el("h3", { textContent: i ? i.titre : `Nouvelle idée pour ${p.nom}`, tabIndex: -1, autofocus: !!i }),
    el("div", { className: "tete-emoji" }, saisie, el("div", { style: "flex:1" }, lTitre)),
    rangee,
    el("div", { className: "groupe" }, "Budget", budgets),
    el("div", { className: "deux-col" }, lPrix, lLieu),
    lLien,
    el("div", { className: "deux-col" }, lTaille, lPour),
    el("div", { className: "bascule" }, el("span", {}, "Envie", el("small", { textContent: "À quel point ça plairait" })), coeurs),
    lNote,
  ];
  if (peutSecret) contenu.push(secret.ligne);
  if (i) contenu.push(achete.ligne);
  contenu.push(el("div", { className: "actions" },
    el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
    el("button", { className: "principal", textContent: i ? "Enregistrer" : "Ajouter" })));
  if (i) contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer cette idée", onclick: async () => {
    if (!(await c.demander({ titre: `Supprimer « ${i.titre} » ?`, texte: i.secret ? "Elle n'était visible que par toi." : "Pour vous deux.", oui: "Supprimer", non: "Garder" }))) return;
    c.ecrire(store.supprimer("idees", i.id)); c.fermerFiche();
  } }));

  c.ouvrirFeuille(contenu, () => {
    const v = {
      titre: titre.value.trim(), emoji: saisie.value.trim() || "🎁", budget, envie,
      prix: prix.value.trim(), lieu: lieu.value.trim(), lien: lien.value.trim(), taille: taille.value.trim(),
      pour: pour.value.trim(), note: note.value.trim(),
    };
    if (!v.titre) return c.toast("Il faut une idée.");
    if (peutSecret) v.secret = secret.caseC.checked;
    if (i) {
      v.achete = achete.caseC.checked ? (i.achete || moi) : null;
      const changes = Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== (i[k] ?? (typeof x === "number" ? 0 : typeof x === "boolean" ? false : x === null ? null : ""))));
      if (Object.keys(changes).length) c.ecrire(store.modifier("idees", i.id, changes));
    } else {
      c.ecrire(store.creer("idees", { ...v, secret: !!v.secret, achete: null, personne: p.id, auteur: moi, cree: Date.now() }));
    }
    c.fermerFiche();
  });
}
