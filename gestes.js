// Deux gestes au doigt, utilisés par l'onglet Cadeaux :
// - deplacable() : rester appuyé sur une carte d'une grille, puis la glisser avant ou après une autre ;
// - recadrer() : fenêtre pour recadrer une photo.

// ---------- Rester appuyé pour déplacer ----------
const APPUI = 400;        // durée de l'appui, en millisecondes
const BORD_HAUT = 70, BORD_BAS = 95;   // près des bords de l'écran, la page défile toute seule
let glisse = false;
// Vrai pendant qu'on déplace une carte : il ne faut pas redessiner la liste à ce moment-là.
export const enDeplacement = () => glisse;

// grille : l'élément qui contient les cartes (position: relative). cartes : celles qu'on peut déplacer, dans l'ordre.
// fini(ordre) : appelé quand on lâche, avec les cartes dans le nouvel ordre (ou null si le geste est annulé).
// Les cartes ne changent pas de place dans la page, seulement leur « order » CSS : sur iPhone,
// déplacer pour de vrai l'élément touché peut couper le geste.
export function deplacable(grille, cartes, fini) {
  let ordre = [...cartes], carte = null, doigt = null, minuteur = null, image = null, survolee = null;
  let x = 0, y = 0, x0 = 0, y0 = 0, gauche0 = 0, haut0 = 0, yPris = 0;
  const numeroter = () => ordre.forEach((k, n) => { k.style.order = n; });
  numeroter();
  for (const k of grille.children) if (!cartes.includes(k)) k.style.order = cartes.length;   // « Nouveau tableau » reste à la fin

  const suivre = () => {
    const r = grille.getBoundingClientRect();
    const px = x - r.left, py = y - r.top;
    const dessous = ordre.find((k) => k !== carte && px >= k.offsetLeft && px <= k.offsetLeft + k.offsetWidth && py >= k.offsetTop && py <= k.offsetTop + k.offsetHeight);
    // Une carte ne cède sa place qu'une fois tant que le doigt reste dessus (sinon elles s'échangent sans arrêt).
    if (dessous && dessous !== survolee) {
      const avant = new Map(ordre.map((k) => [k, [k.offsetLeft, k.offsetTop]]));
      const vers = ordre.indexOf(dessous);
      ordre = ordre.filter((k) => k !== carte);
      ordre.splice(vers, 0, carte);
      numeroter();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) for (const k of ordre) {
        const [gx, gy] = avant.get(k), dx = gx - k.offsetLeft, dy = gy - k.offsetTop;
        if (k !== carte && (dx || dy)) k.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 180, easing: "ease-out" });
      }
    }
    survolee = dessous || null;
    carte.style.transform = `translate(${px - x0 + gauche0 - carte.offsetLeft}px, ${py - y0 + haut0 - carte.offsetTop}px) scale(1.05)`;
  };
  const defiler = () => {
    // Seulement si le doigt est allé vers ce bord : une carte prise tout en bas ne fait pas filer la page.
    // Plus le doigt est près du bord, plus ça va vite.
    const haut = BORD_HAUT - y, bas = y - (innerHeight - BORD_BAS);
    const pas = haut > 0 && y < yPris - 20 ? -Math.ceil(haut / 8) : bas > 0 && y > yPris + 20 ? Math.ceil(bas / 8) : 0;
    if (pas) { scrollBy(0, pas); suivre(); }
    image = requestAnimationFrame(defiler);
  };
  const commencer = () => {
    if (!carte.isConnected) return arreter();
    glisse = true; yPris = y;
    const r = grille.getBoundingClientRect();
    x0 = x - r.left; y0 = y - r.top; gauche0 = carte.offsetLeft; haut0 = carte.offsetTop;
    carte.classList.add("en-main");
    navigator.vibrate?.(15);
    suivre();
    image = requestAnimationFrame(defiler);
  };
  const arreter = () => {
    clearTimeout(minuteur); cancelAnimationFrame(image);
    removeEventListener("pointermove", bouger);
    removeEventListener("pointerup", lacher);
    removeEventListener("pointercancel", lacher);
    carte = null;
  };
  const bouger = (e) => {
    if (e.pointerId !== doigt) return;
    if (!glisse && Math.hypot(e.clientX - x, e.clientY - y) > 10) return arreter();   // il fait défiler la page
    if (!glisse) return;
    x = e.clientX; y = e.clientY;
    suivre();
  };
  const lacher = (e) => {
    if (e.pointerId !== doigt) return;
    if (!glisse) return arreter();
    carte.classList.remove("en-main");
    carte.style.transform = "";
    arreter();
    glisse = false;
    // Le « clic » qui suit le lâcher ne doit pas ouvrir un tableau.
    const bloquer = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    addEventListener("click", bloquer, true);
    setTimeout(() => removeEventListener("click", bloquer, true), 350);
    fini(e.type === "pointerup" ? ordre : null);
  };
  grille.addEventListener("pointerdown", (e) => {
    const k = cartes.find((q) => q.contains(e.target));
    if (!k || carte || e.button !== 0) return;
    carte = k; doigt = e.pointerId; x = e.clientX; y = e.clientY; survolee = null;
    addEventListener("pointermove", bouger);
    addEventListener("pointerup", lacher);
    addEventListener("pointercancel", lacher);
    minuteur = setTimeout(commencer, APPUI);
  });
  // Pendant le déplacement, le doigt ne fait pas défiler la page ; et pas de menu « Enregistrer l'image ».
  grille.addEventListener("touchmove", (e) => { if (glisse) e.preventDefault(); }, { passive: false });
  grille.addEventListener("contextmenu", (e) => { if (carte) e.preventDefault(); });
}

// ---------- Recadrer une photo ----------
// Renvoie la photo recadrée (texte « data:image/jpeg… »), la même si on garde tout, ou null si on annule.
export async function recadrer(el, src) {
  const img = el("img", { src, alt: "Photo à recadrer", draggable: false });
  await img.decode();
  const cadre = el("div", { className: "cadre" }, ...["hg", "hd", "bg", "bd"].map((coin) => {
    const p = el("i", { className: "coin-cadre " + coin });
    p.dataset.coin = coin;
    return p;
  }));
  const zone = el("div", { className: "zone-recadrage" }, img, cadre);
  // Le cadre, en proportion de la photo (0 à 1).
  let c = { x: 0, y: 0, l: 1, h: 1 };
  const dessiner = () => { cadre.style.cssText = `left:${c.x * 100}%;top:${c.y * 100}%;width:${c.l * 100}%;height:${c.h * 100}%`; };
  dessiner();

  let depart = null;
  const entre = (v, min, max) => Math.max(min, Math.min(max, v));
  zone.onpointerdown = (e) => {
    if (depart || !cadre.contains(e.target)) return;
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    depart = { id: e.pointerId, px: e.clientX, py: e.clientY, coin: e.target.dataset.coin || "", ...c };
  };
  zone.onpointermove = (e) => {
    if (e.pointerId !== depart?.id) return;
    const r = zone.getBoundingClientRect(), d = depart;
    const dx = (e.clientX - d.px) / r.width, dy = (e.clientY - d.py) / r.height;
    const minL = Math.min(1, 64 / r.width), minH = Math.min(1, 64 / r.height);
    c = { x: d.x, y: d.y, l: d.l, h: d.h };
    if (!d.coin) { c.x = entre(d.x + dx, 0, 1 - d.l); c.y = entre(d.y + dy, 0, 1 - d.h); }
    if (d.coin.endsWith("g")) { c.x = entre(d.x + dx, 0, d.x + d.l - minL); c.l = d.x + d.l - c.x; }
    if (d.coin.endsWith("d")) c.l = entre(d.l + dx, minL, 1 - d.x);
    if (d.coin.startsWith("h")) { c.y = entre(d.y + dy, 0, d.y + d.h - minH); c.h = d.y + d.h - c.y; }
    if (d.coin.startsWith("b")) c.h = entre(d.h + dy, minH, 1 - d.y);
    dessiner();
  };
  zone.onpointerup = zone.onpointercancel = (e) => { if (e.pointerId === depart?.id) depart = null; };

  return new Promise((ok) => {
    const fenetre = el("dialog", { className: "recadrage" });
    const fin = (rep) => { fenetre.close(); fenetre.remove(); ok(rep); };
    const couper = () => {
      const L = img.naturalWidth, H = img.naturalHeight;
      const l = Math.max(1, Math.round(c.l * L)), h = Math.max(1, Math.round(c.h * H));
      if (l === L && h === H) return fin(src);   // photo entière : rien à couper
      const toile = el("canvas", { width: l, height: h });
      toile.getContext("2d").drawImage(img, Math.round(c.x * L), Math.round(c.y * H), l, h, 0, 0, l, h);
      fin(toile.toDataURL("image/jpeg", 0.9));
    };
    fenetre.append(el("div", {},
      el("h3", { textContent: "Recadrer la photo", tabIndex: -1, autofocus: true }),
      el("p", { className: "sous", textContent: "Tire les coins, puis glisse le cadre pour le placer." }),
      zone,
      el("div", { className: "actions" },
        el("button", { type: "button", textContent: "Annuler", onclick: () => fin(null) }),
        el("button", { type: "button", className: "principal", textContent: "Recadrer", onclick: couper }))));
    fenetre.oncancel = (e) => { e.preventDefault(); fin(null); };
    document.body.append(fenetre);
    fenetre.showModal();
  });
}
