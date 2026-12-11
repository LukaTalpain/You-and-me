// Boîte à idées pour améliorer l'app. Chacun écrit ses idées ici (collection "suggestions"),
// Claude peut lire cette collection directement (lecture publique, voir firestore.rules) :
// il suffit de lui demander « quoi de neuf dans les idées ». Rien à envoyer.
import * as store from "./store.js";

let c = null;
let idees = [];
let stop = null;
let liste = null;          // la partie de la fiche à redessiner quand les idées changent
export const init = (outils) => { c = outils; };

export function suivre() {
  stop?.();
  stop = store.ecouter("suggestions", (l) => { idees = l.sort((a, b) => a.cree - b.cree); dessiner(); },
    (e) => c.toast("Idées : " + (e.code === "permission-denied" ? "il faut publier les nouvelles règles Firestore." : e.code)));
}
export function arreter() { stop?.(); stop = null; idees = []; }
const enAttente = () => idees.filter((i) => !i.envoye);

function texteAEnvoyer(l) {
  const lignes = l.map((i) => `• ${c.prenom(i.auteur)} : ${i.texte}`);
  return `Idées pour l'app Nous Deux (${l.length}) :\n\n${lignes.join("\n\n")}`;
}

async function envoyer() {
  const l = enAttente();
  if (!l.length) return;
  const texte = texteAEnvoyer(l);
  let ok = false;
  if (navigator.share) {
    try { await navigator.share({ text: texte }); ok = true; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  if (!ok) {
    try { await navigator.clipboard.writeText(texte); ok = true; c.toast("Copié ! Colle-le dans ta conversation avec Claude."); }
    catch { c.toast("Impossible de copier. Fais un appui long sur le texte pour le copier."); return; }
  }
  const quand = Date.now();
  for (const i of l) c.ecrire(store.modifier("suggestions", i.id, { envoye: quand }));
}

function dessiner() {
  if (!liste?.isConnected) { liste = null; return; }
  const { el } = c;
  const moi = c.moi().uid;
  const att = enAttente();
  const envoyees = idees.filter((i) => i.envoye).slice(-8).reverse();
  const ligne = (i) => {
    const d = el("div", { className: "idee-app" + (i.envoye ? " envoyee" : "") }, c.avatar(i.auteur), el("p", { textContent: i.texte }));
    if (!i.envoye && i.auteur === moi) d.append(el("button", { type: "button", className: "retirer", ariaLabel: "Retirer", textContent: "✕",
      onclick: () => c.ecrire(store.supprimer("suggestions", i.id)) }));
    return d;
  };
  liste.replaceChildren(
    ...(att.length ? att.map(ligne) : [el("p", { className: "sous", textContent: "Aucune idée pour l'instant. Écris la première !" })]),
    el("p", { className: "bandeau-claude", textContent: "✅ Chaque idée enregistrée, Claude la voit. Luka n'a qu'à lui demander « quoi de neuf dans les idées ? »" }),
    el("details", {}, el("summary", { textContent: "Copier le texte quand même" }),
      el("button", { type: "button", textContent: "📋 Copier / partager les idées", disabled: !att.length, onclick: envoyer })));
  if (envoyees.length) liste.append(el("details", {}, el("summary", { textContent: `Déjà traitées (${idees.filter((i) => i.envoye).length})` }), ...envoyees.map(ligne)));
}

export function ouvrir() {
  const { el } = c;
  const champ = el("textarea", { rows: 3, maxLength: 1000, placeholder: "Ex. : pouvoir mettre une photo sur les cadeaux…" });
  liste = el("div", { className: "liste-idees-app" });
  const contenu = [
    el("h3", { textContent: "💡 Idées pour l'app", tabIndex: -1, autofocus: true }),
    el("p", { className: "sous", textContent: "Notez ici ce que vous voulez changer ou ajouter dans l'app. Claude les lit directement." }),
    el("label", {}, "Nouvelle idée", champ),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Fermer", onclick: c.fermerFiche }),
      el("button", { className: "principal", textContent: "Ajouter l'idée" })),
    liste,
  ];
  c.ouvrirFeuille(contenu, () => {
    const texte = champ.value.trim();
    if (!texte) return c.toast("Écris ton idée d'abord.");
    c.ecrire(store.creer("suggestions", { texte, auteur: c.moi().uid, cree: Date.now(), envoye: null }));
    champ.value = "";
    champ.blur();
  });
  dessiner();
}
