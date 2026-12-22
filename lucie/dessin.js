// Dessin : une toile plein écran, et la préparation des images (réduites pour tenir dans Firestore).
const COULEURS = ["#16211e", "#ffffff", "#e3302b", "#f58220", "#ffcf1a", "#00803c", "#7ccf4a", "#2467d6", "#7a4fd0", "#8a5a34"];
const TAILLES = [.006, .016, .045];          // épaisseur du trait, en part de la largeur
const L = 1200, H = 1500;                    // taille de l'image gardée
let traits = [];                             // [{ c, t, p: [[x, y]…] }], de 0 à 1 ; reste en mémoire si on quitte sans garder
let couleur = COULEURS[0], taille = 1, courant = null, doigt = null;

const toile = document.getElementById("toile"), canvas = toile.querySelector("canvas"), ctx = canvas.getContext("2d");
export const enCours = () => traits.length > 0;

function tracer(x, l, h, { c, t, p }) {
  x.strokeStyle = x.fillStyle = c; x.lineWidth = t * l; x.lineCap = x.lineJoin = "round";
  x.beginPath();
  if (p.length === 1) { x.arc(p[0][0] * l, p[0][1] * h, t * l / 2, 0, 7); return x.fill(); }
  x.moveTo(p[0][0] * l, p[0][1] * h);
  // Courbe par les milieux : le trait est lisse même si le doigt va vite.
  for (let i = 1; i < p.length - 1; i++) x.quadraticCurveTo(p[i][0] * l, p[i][1] * h, (p[i][0] + p[i + 1][0]) / 2 * l, (p[i][1] + p[i + 1][1]) / 2 * h);
  x.lineTo(p.at(-1)[0] * l, p.at(-1)[1] * h);
  x.stroke();
}
function peindre(x, l, h) { x.fillStyle = "#fff"; x.fillRect(0, 0, l, h); for (const t of traits) tracer(x, l, h, t); }

// L'image des traits finis est gardée de côté : pendant un trait, on ne redessine que lui.
const fond = document.createElement("canvas");
function rafraichir(tout = true) {
  if (tout) { fond.width = canvas.width; fond.height = canvas.height; peindre(fond.getContext("2d"), fond.width, fond.height); }
  ctx.drawImage(fond, 0, 0);
  if (courant) tracer(ctx, canvas.width, canvas.height, courant);
}
function dimensionner() {
  if (!toile.open) return;
  const l = Math.min(toile.clientWidth - 16, (toile.clientHeight - toile.querySelector(".outils-dessin").offsetHeight - 24) * L / H), d = Math.min(devicePixelRatio, 2.5);
  canvas.style.width = l + "px"; canvas.style.height = l * H / L + "px";
  canvas.width = Math.round(l * d); canvas.height = Math.round(l * d * H / L);
  rafraichir();
}
addEventListener("resize", dimensionner);

const point = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map((v) => Math.round(v * 1e4) / 1e4); };
canvas.addEventListener("pointerdown", (e) => {
  if (doigt !== null) return;   // un seul doigt dessine
  doigt = e.pointerId; canvas.setPointerCapture(doigt);
  courant = { c: couleur, t: TAILLES[taille], p: [point(e)] };
  rafraichir(false);
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerId !== doigt) return;
  const l = e.getCoalescedEvents?.() || [];
  for (const x of l.length ? l : [e]) courant.p.push(point(x));
  rafraichir(false);
});
for (const fin of ["pointerup", "pointercancel"]) canvas.addEventListener(fin, (e) => {
  if (e.pointerId !== doigt) return;
  doigt = null; traits.push(courant);
  tracer(fond.getContext("2d"), fond.width, fond.height, courant);
  courant = null; rafraichir(false); outils();
});

let garder = null;
function outils() {
  const b = (nom, onclick, className = "") => Object.assign(document.createElement("button"), { type: "button", ariaLabel: nom, onclick, className });
  const texte = (nom, f, classe) => { const x = b(nom, f, classe); x.textContent = nom; return x; };
  toile.querySelector(".crayons").replaceChildren(...COULEURS.map((c, i) => {
    const x = b(c === "#ffffff" ? "Blanc, pour gommer" : `Couleur ${i + 1}`, () => { couleur = c; outils(); }, c === couleur ? "on" : "");
    x.style.background = c; x.ariaPressed = String(c === couleur); return x;
  }));
  const annuler = texte("Annuler", () => { traits.pop(); rafraichir(); outils(); });
  annuler.disabled = !traits.length;
  const ok = texte("Garder", () => {
    const image = document.createElement("canvas");
    image.width = L; image.height = H; peindre(image.getContext("2d"), L, H);
    const f = garder;
    traits = []; toile.close(); f(reduire(image));
  }, "principal");
  ok.disabled = !traits.length;
  toile.querySelector(".reglages-dessin").replaceChildren(
    texte("Fermer", () => toile.close()),
    ...TAILLES.map((t, i) => { const x = b(["Trait fin", "Trait moyen", "Trait épais"][i], () => { taille = i; outils(); }, "taille" + (i === taille ? " on" : "")); const p = document.createElement("i"); p.style.width = p.style.height = [5, 11, 20][i] + "px"; x.append(p); return x; }),
    annuler, ok);
}

// quand(dessin) est appelé avec { image, mini } si on garde le dessin.
export function ouvrir(quand) {
  garder = quand;
  outils(); toile.showModal(); dimensionner();
}

// Une image et sa miniature, en JPEG. Un document Firestore ne dépasse pas 1 Mo.
function jpeg(source, cote, max) {
  for (let q = .85; ; q = Math.max(.45, q - .1), cote *= .85) {
    const k = Math.min(1, cote / Math.max(source.width, source.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(source.width * k)); c.height = Math.max(1, Math.round(source.height * k));
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(source, 0, 0, c.width, c.height);
    const s = c.toDataURL("image/jpeg", q);
    if (s.length <= max || cote < 200) return s;
  }
}
const reduire = (source) => ({ image: jpeg(source, 1500, 700000), mini: jpeg(source, 420, 40000) });
async function ouvrirPhoto(fichier, faire) {
  const image = await createImageBitmap(fichier, { imageOrientation: "from-image" });
  try { return faire(image); } finally { image.close(); }
}
export const depuisPhoto = (fichier) => ouvrirPhoto(fichier, reduire);
// Pour les demandes : trois photos doivent tenir dans une seule fiche Firestore.
export const photoReduite = (fichier) => ouvrirPhoto(fichier, (i) => jpeg(i, 1200, 300000));
