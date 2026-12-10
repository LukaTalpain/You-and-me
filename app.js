import * as store from "./store.js";

// Pour ajouter une rubrique (séries, voyages…) : une entrée ici + son nom dans firestore.rules.
const RUBRIQUES = {
  notes:  { nom: "Notes",   icone: "📝", champs: [["titre", "Titre"], ["texte", "Texte", "textarea"]] },
  restos: { nom: "Restos",  icone: "🍽️", notes: true, champs: [["titre", "Nom du resto"], ["details", "Lieu"], ["commentaire", "Commentaire", "textarea"]] },
  films:  { nom: "Films",   icone: "🎬", notes: true, champs: [["titre", "Titre du film"], ["details", "Année, plateforme, ciné…"], ["commentaire", "Commentaire", "textarea"]] },
  envies: { nom: "À faire", icone: "✨", coche: true, champs: [["titre", "On veut…"]] },
};

const $ = (s) => document.querySelector(s);
let moi = null;          // utilisateur connecté
let onglet = "notes";
let donnees = {};        // { rubrique: [éléments] }
let membres = {};        // { uid: prénom }
let ecoutes = [];        // fonctions de désabonnement

// Crée un élément. Le texte passe par textContent : rien n'est interprété comme du HTML.
function el(tag, attrs = {}, ...enfants) {
  const n = Object.assign(document.createElement(tag), attrs);
  n.append(...enfants.filter((e) => e !== null && e !== undefined));
  return n;
}

function toast(message) {
  const t = $("#toast");
  t.textContent = message;
  t.hidden = false;
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => (t.hidden = true), 4000);
}

// Pas de "await" sur les écritures : hors ligne, la promesse n'aboutit qu'au retour du réseau.
const ecrire = (promesse) => promesse.catch((e) => toast("Échec de l'enregistrement : " + (e.code || e.message)));

const etoiles = (n) => (n ? "★".repeat(n) + "☆".repeat(5 - n) : "pas encore noté");
const prenom = (uid) => membres[uid] || (uid === moi.uid ? "Moi" : "L'autre");

function carte(col, item) {
  const r = RUBRIQUES[col];
  if (r.coche) {
    const caseACocher = el("input", { type: "checkbox", checked: !!item.fait, ariaLabel: "Fait" });
    caseACocher.onchange = () => ecrire(store.modifier(col, item.id, { fait: caseACocher.checked }));
    return el("div", { className: "carte ligne" + (item.fait ? " fait" : "") },
      caseACocher, el("button", { type: "button", textContent: item.titre, onclick: () => ouvrirFiche(col, item) }));
  }
  const c = el("button", { type: "button", className: "carte", onclick: () => ouvrirFiche(col, item) },
    el("h2", { textContent: item.titre }));
  if (item.details) c.append(el("div", { className: "sous", textContent: item.details }));
  const texte = item.texte || item.commentaire;
  if (texte) c.append(el("div", { className: "sous apercu", textContent: texte }));
  if (r.notes) {
    const uids = new Set([moi.uid, ...Object.keys(membres), ...Object.keys(item.ratings || {})]);
    for (const uid of uids) {
      c.append(el("div", { className: "note" },
        el("span", { textContent: prenom(uid) }),
        el("span", { className: "etoiles", textContent: etoiles(item.ratings?.[uid]) })));
    }
  }
  return c;
}

function afficher() {
  const r = RUBRIQUES[onglet];
  $("#titre").textContent = r.nom;
  $("#btn-profil").textContent = "👤 " + prenom(moi.uid);
  $("#onglets").replaceChildren(...Object.entries(RUBRIQUES).map(([cle, { nom, icone }]) =>
    el("button", { type: "button", className: cle === onglet ? "actif" : "", onclick: () => { onglet = cle; afficher(); } },
      el("span", { textContent: icone }), nom)));
  // Non faits d'abord, puis les plus récents.
  const items = [...(donnees[onglet] || [])].sort((a, b) => (!!a.fait - !!b.fait) || b.cree - a.cree);
  $("#liste").replaceChildren(...(items.length
    ? items.map((i) => carte(onglet, i))
    : [el("p", { className: "vide", textContent: "Rien ici pour l'instant. Ajoutez avec le bouton +" })]));
}

function ouvrirFiche(col, item) {
  const r = RUBRIQUES[col];
  const form = $("#form-fiche");
  const saisies = {};
  const ancienneNote = item?.ratings?.[moi.uid] || 0;
  let note = ancienneNote;

  const champs = r.champs.map(([cle, libelle, type]) => {
    const s = el(type === "textarea" ? "textarea" : "input", { value: item?.[cle] || "", required: cle === "titre" });
    if (type === "textarea") s.rows = col === "notes" ? 10 : 3;
    saisies[cle] = s;
    return el("label", {}, libelle, s);
  });

  let blocNote = null;
  if (r.notes) {
    const choix = el("div", { className: "choix" });
    const dessiner = () => choix.replaceChildren(...[1, 2, 3, 4, 5].map((n) =>
      el("button", { type: "button", textContent: n <= note ? "★" : "☆", ariaLabel: n + " étoiles",
        onclick: () => { note = note === n ? 0 : n; dessiner(); } })));
    dessiner();
    blocNote = el("div", {}, el("div", { className: "sous", textContent: "Ma note" }), choix);
  }

  const fermer = () => $("#fiche").close();
  const actions = el("div", { className: "actions" });
  if (item) {
    actions.append(el("button", { type: "button", className: "supprimer", textContent: "Supprimer", onclick: () => {
      if (!confirm(`Supprimer « ${item.titre} » pour vous deux ?`)) return;
      ecrire(store.supprimer(col, item.id));
      fermer();
    } }));
  }
  actions.append(el("button", { type: "button", textContent: "Annuler", onclick: fermer }),
    el("button", { className: "principal", textContent: "Enregistrer" }));

  form.replaceChildren(...champs, ...(blocNote ? [blocNote] : []), actions);
  form.onsubmit = (e) => {
    e.preventDefault();
    const valeurs = Object.fromEntries(Object.entries(saisies).map(([k, s]) => [k, s.value.trim()]));
    if (!valeurs.titre) return toast("Il faut un titre.");
    if (item) {
      // Seuls les champs modifiés sont envoyés, pour ne pas écraser ceux de l'autre.
      const changes = Object.fromEntries(Object.entries(valeurs).filter(([k, v]) => v !== (item[k] || "")));
      const nouvelleNote = note !== ancienneNote ? note : undefined;
      if (Object.keys(changes).length || nouvelleNote !== undefined)
        ecrire(store.modifier(col, item.id, changes, moi.uid, nouvelleNote));
    } else {
      const doc = { ...valeurs, cree: Date.now() };
      if (r.notes) doc.ratings = note ? { [moi.uid]: note } : {};
      if (r.coche) doc.fait = false;
      ecrire(store.creer(col, doc));
    }
    fermer();
  };
  $("#fiche").showModal();
}

function montrer(id) {
  for (const x of ["chargement", "connexion", "app"]) $("#" + x).hidden = x !== id;
}

function demarrer(utilisateur) {
  ecoutes.forEach((stop) => stop());
  ecoutes = []; donnees = {}; membres = {};
  moi = utilisateur;
  $("#fiche").close();
  if (!moi) return montrer("connexion");
  const erreur = (e) => toast(e.code === "permission-denied"
    ? "Accès refusé : vérifie les UID dans les règles Firestore." : "Erreur : " + e.code);
  for (const col of Object.keys(RUBRIQUES))
    ecoutes.push(store.ecouter(col, (items) => { donnees[col] = items; afficher(); }, erreur));
  ecoutes.push(store.ecouter("membres", (l) => { membres = Object.fromEntries(l.map((m) => [m.id, m.nom])); afficher(); }, erreur));
  montrer("app");
  afficher();
}

$("#ajouter").onclick = () => ouvrirFiche(onglet);

$("#btn-profil").onclick = () => {
  const nom = prompt("Ton prénom (laisse vide pour te déconnecter) :", membres[moi.uid] || "");
  if (nom === null) return;
  if (nom.trim()) ecrire(store.ecrireMembre(moi.uid, nom.trim().slice(0, 30)));
  else if (confirm("Se déconnecter ?")) store.deconnecter();
};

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

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
