// « Position » (rubrique du Carnet) : où est l'autre, sur une carte, avec l'heure de la dernière mise à jour.
// Collection "positions" : un document par personne { uid, lat, lng, quand, source, pause }.
// L'ID du document est une longue clé secrète : c'est elle qui permet aux automatisations
// (Raccourcis sur iPhone, MacroDroid sur Android) d'envoyer la position sans compte.
// La clé permet seulement de MODIFIER sa position : la lecture reste réservée à nous deux (firestore.rules).
// lat / lng sont du texte : Raccourcis écrit parfois « 45,76 » (virgule à la française).
import * as store from "./store.js";

const PROJET = "yu-mi-2754c";
const URL_ENVOI = `https://firestore.googleapis.com/v1/projects/${PROJET}/databases/(default)/documents:commit`;
const LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/leaflet";
const TOUTES_LES = 5 * 60 * 1000;   // l'app ouverte renvoie ma position au plus toutes les 5 minutes

let c = null;
let docs = [];
let stop = null;
let carte = null, zoneCarte = null, marqueurs = {}, cadree = false;
let dernierEnvoi = 0, envoiEnCours = false, refus = false;
export const init = (outils) => { c = outils; };

export function suivre() {
  stop?.();
  stop = store.ecouter("positions", (l) => { docs = l; dessinerMarqueurs(); c.rafraichir(); },
    (e) => c.toast("Position : " + (e.code === "permission-denied" ? "il faut publier les nouvelles règles Firestore." : e.code)));
}
export function arreter() { stop?.(); stop = null; docs = []; dernierEnvoi = 0; refus = false; }

const moiUid = () => c.moi().uid;
const millis = (d) => d.quand?.toMillis?.() ?? (d.quand ? 0 : Date.now());   // null = envoi en cours (heure du serveur pas encore reçue)
const nombre = (t) => parseFloat(String(t ?? "").replace(",", ".").replace(/[−–]/, "-"));
// Mon document (s'il y en a plusieurs, le plus récent). Celui de l'autre : idem.
const docDe = (uid) => docs.filter((d) => d.uid === uid).sort((a, b) => millis(b) - millis(a))[0] || null;
const autreUid = () => [...new Set(docs.map((d) => d.uid))].find((u) => u !== moiUid()) || c.autreUid();
const pointDe = (d) => {
  if (!d || d.pause) return null;
  const lat = nombre(d.lat), lng = nombre(d.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
};

function nouvelleCle() {
  const o = crypto.getRandomValues(new Uint8Array(24));
  return [...o].map((x) => x.toString(16).padStart(2, "0")).join("");   // 48 caractères
}

// ——— Envoi de MA position depuis l'app ———
function envoyer(lat, lng) {
  const d = docDe(moiUid());
  const champs = { lat: String(lat), lng: String(lng), quand: store.heureServeur(), source: "app" };
  if (d) return store.majDoc("positions", d.id, champs);
  return store.ecrireDoc("positions", nouvelleCle(), { uid: moiUid(), pause: false, ...champs });
}

// silencieux = sans message (au démarrage de l'app). force = même si on vient d'envoyer.
export function mettreAJour({ silencieux = false, force = false } = {}) {
  if (!c?.moi() || envoiEnCours || !("geolocation" in navigator)) return;
  if (docDe(moiUid())?.pause) return;
  if (!force && Date.now() - dernierEnvoi < TOUTES_LES) return;
  envoiEnCours = true;
  if (!silencieux) c.toast("📍 Recherche de ta position…");
  navigator.geolocation.getCurrentPosition((p) => {
    envoiEnCours = false; refus = false; dernierEnvoi = Date.now();
    c.ecrire(envoyer(p.coords.latitude.toFixed(6), p.coords.longitude.toFixed(6)));
    if (!silencieux) c.toast("📍 Position mise à jour");
  }, (e) => {
    envoiEnCours = false;
    if (e.code === 1) refus = true;
    if (!silencieux) c.toast(e.code === 1 ? "Position refusée : autorise-la dans les réglages du téléphone." : "Position introuvable pour l'instant.");
    c.rafraichir();
  }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
}

// Au démarrage / retour dans l'app : seulement si la position est DÉJÀ autorisée (pas de question surprise).
export async function auDemarrage() {
  try {
    const p = await navigator.permissions?.query({ name: "geolocation" });
    if (p?.state === "granted") mettreAJour({ silencieux: true });
  } catch { /* navigateur sans permissions.query : on attend l'ouverture de la rubrique */ }
}

// ——— Carte (Leaflet + fond de carte OpenStreetMap, chargés seulement quand on ouvre la rubrique) ———
let chargement = null;
function chargerLeaflet() {
  if (window.L) return Promise.resolve();
  chargement ??= new Promise((ok, ko) => {
    document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: LEAFLET + ".css" }));
    const s = Object.assign(document.createElement("script"), { src: LEAFLET + ".js", onload: ok, onerror: () => { chargement = null; ko(); } });
    document.head.append(s);
  });
  return chargement;
}

function creerCarte() {
  zoneCarte = c.el("div", { className: "carte-position" });
  chargerLeaflet().then(() => {
    carte = L.map(zoneCarte, { zoomControl: false, attributionControl: true }).setView([46.6, 2.4], 5);
    // Fond de carte OpenStreetMap : gratuit, sans clé API (CARTO demandait une clé, remarque de Luka).
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(carte);
    dessinerMarqueurs();
  }).catch(() => zoneCarte.replaceChildren(c.el("p", { className: "rien", textContent: "Carte indisponible (pas de réseau ?)." })));
}

function dessinerMarqueurs() {
  if (!carte) return;
  const points = [];
  for (const uid of [moiUid(), autreUid()].filter(Boolean)) {
    const pt = pointDe(docDe(uid));
    if (!pt) { marqueurs[uid]?.remove(); delete marqueurs[uid]; continue; }
    points.push(pt);
    const icone = L.divIcon({ className: "", iconSize: [36, 44], iconAnchor: [18, 42],
      html: `<div class="epingle" style="--c:${c.couleur(uid)}"><b>${c.initiale(uid)}</b></div>` });
    if (marqueurs[uid]) marqueurs[uid].setLatLng(pt).setIcon(icone);
    else marqueurs[uid] = L.marker(pt, { icon: icone }).addTo(carte);
  }
  if (!cadree && points.length) { cadrer(points); cadree = true; }
}
function cadrer(points) {
  if (!carte || !points.length) return;
  if (points.length === 1) carte.setView(points[0], 14);
  else carte.fitBounds(points, { padding: [50, 50], maxZoom: 15 });
}

// ——— Affichage de la rubrique ———
function ilYA(ms) {
  const min = Math.round((Date.now() - ms) / 60000);
  const heure = new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const jour = new Date(ms).toDateString() === new Date().toDateString() ? "" : " le " + new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const quand = min < 1 ? "à l'instant" : min < 60 ? `il y a ${min} min` : min < 24 * 60 ? `il y a ${Math.floor(min / 60)} h` : `il y a ${Math.floor(min / 1440)} j`;
  return `${quand} (${heure}${jour})`;
}

function ligne(uid) {
  const d = docDe(uid);
  const pt = pointDe(d);
  const nom = uid === moiUid() ? "Moi" : c.prenom(uid);
  const texte = !d ? (uid === moiUid() ? "Pas encore partagée" : "Pas encore partagée par " + c.prenom(uid))
    : d.pause ? "Partage en pause"
    : !pt ? "Position inconnue"
    : ilYA(millis(d)) + (d.source === "auto" ? " · envoi automatique" : " · depuis l'app");
  const b = c.el("button", { type: "button", className: "carte ligne-position", disabled: !pt,
    onclick: () => { if (pt && carte) carte.setView(pt, 15); } },
    c.avatar(uid), c.el("span", {}, c.el("b", { textContent: nom }), c.el("small", { textContent: texte })));
  if (pt && uid !== moiUid()) b.append(c.el("a", { className: "lien-plans", textContent: "Itinéraire", target: "_blank", rel: "noopener",
    href: `https://www.google.com/maps/dir/?api=1&destination=${pt[0]},${pt[1]}`, onclick: (e) => e.stopPropagation() }));
  return b;
}

export function afficher(liste) {
  if (!zoneCarte) creerCarte();
  const moi = moiUid(), autre = autreUid();
  const monDoc = docDe(moi);
  const tous = [moi, autre].filter(Boolean).map((u) => pointDe(docDe(u))).filter(Boolean);
  const boutons = c.el("div", { className: "actions-position" },
    c.el("button", { type: "button", className: "principal", textContent: monDoc?.pause ? "▶︎ Reprendre le partage" : "📍 Mettre à jour ma position",
      onclick: () => {
        if (monDoc?.pause) { c.ecrire(store.majDoc("positions", monDoc.id, { pause: false })).then(() => mettreAJour({ force: true })); return; }
        mettreAJour({ force: true });
      } }),
    c.el("button", { type: "button", textContent: "🗺️ Nous deux", disabled: !tous.length, onclick: () => cadrer(tous) }));
  const reglages = c.el("button", { type: "button", className: "carte bouton-auto", onclick: ouvrirReglages },
    c.el("b", { textContent: "⚙︎ Envoi automatique" }),
    c.el("small", { textContent: "Raccourcis (iPhone) ou MacroDroid (Android) envoient ta position même quand l'app est fermée." }));
  const enTete = refus ? [c.el("p", { className: "bandeau-claude", textContent: "La position est refusée pour l'app : autorise-la dans les réglages du téléphone (Safari ou Chrome > Position)." })] : [];
  liste.replaceChildren(...enTete, zoneCarte, ligne(moi), ...(autre ? [ligne(autre)] : []), boutons, reglages);
  carte?.invalidateSize();
  mettreAJour({ silencieux: true });
}

// ——— Réglages de l'envoi automatique : la clé à copier dans Raccourcis / MacroDroid ———
function texteEnvoi(cle) {
  return JSON.stringify({ writes: [{
    update: { name: `projects/${PROJET}/databases/(default)/documents/positions/${cle}`,
      fields: { lat: { stringValue: "LATITUDE" }, lng: { stringValue: "LONGITUDE" }, source: { stringValue: "auto" } } },
    updateMask: { fieldPaths: ["lat", "lng", "source"] },
    updateTransforms: [{ fieldPath: "quand", setToServerValue: "REQUEST_TIME" }],
    currentDocument: { exists: true },
  }] });
}

function blocCopie(titre, texte) {
  const zone = c.el("textarea", { readOnly: true, rows: texte.length > 100 ? 6 : 2, value: texte, className: "texte-copie" });
  return c.el("div", { className: "groupe" }, titre, zone,
    c.el("button", { type: "button", textContent: "📋 Copier", onclick: () => {
      navigator.clipboard?.writeText(texte).then(() => c.toast("Copié !"), () => { zone.select(); c.toast("Sélectionne le texte et copie-le"); });
    } }));
}

async function ouvrirReglages() {
  let d = docDe(moiUid());
  if (!d) {   // pas encore de document : on le crée (sans position) pour avoir une clé
    const cle = nouvelleCle();
    await c.ecrire(store.ecrireDoc("positions", cle, { uid: moiUid(), pause: false, lat: "", lng: "", quand: store.heureServeur(), source: "app" }));
    d = { id: cle, uid: moiUid() };
  }
  const contenu = [
    c.el("h2", { textContent: "Envoi automatique" }),
    c.el("p", { className: "sous", textContent: "Copie ces deux textes dans ton automatisation (étapes envoyées par Claude à Luka). Dans le texte d'envoi, remplace LATITUDE et LONGITUDE par les variables de position." }),
    c.el("p", { className: "sous", textContent: "🔒 Garde-les pour toi : ils permettent de changer TA position (pas de la voir)." }),
    blocCopie("Adresse (URL), méthode POST", URL_ENVOI),
    blocCopie("Texte d'envoi (corps de la requête)", texteEnvoi(d.id)),
    c.el("button", { type: "button", textContent: d.pause ? "▶︎ Reprendre le partage" : "⏸ Mettre mon partage en pause", onclick: () => {
      c.ecrire(store.majDoc("positions", d.id, d.pause ? { pause: false } : { pause: true, lat: "", lng: "" }));
      c.fermerFiche();
      c.toast(d.pause ? "Partage repris" : "Partage en pause : ta position est effacée");
    } }),
    c.el("button", { type: "button", className: "danger", textContent: "🔑 Changer de clé", onclick: async () => {
      if (!await c.demander({ titre: "Changer de clé ?", texte: "L'ancienne clé ne marchera plus : il faudra recopier le nouveau texte dans ton automatisation.", oui: "Changer" })) return;
      const nouvelle = nouvelleCle();
      const garde = { uid: moiUid(), pause: !!d.pause, lat: d.lat || "", lng: d.lng || "", quand: store.heureServeur(), source: d.source || "app" };
      await c.ecrire(store.ecrireDoc("positions", nouvelle, garde));
      for (const vieux of docs.filter((x) => x.uid === moiUid() && x.id !== nouvelle)) c.ecrire(store.supprimer("positions", vieux.id));
      c.fermerFiche();
      c.toast("Nouvelle clé créée");
    } }),
    c.el("button", { type: "button", textContent: "Fermer", onclick: c.fermerFiche }),
  ];
  c.ouvrirFeuille(contenu, c.fermerFiche);
}
