// Garde l'app de Lucie disponible hors ligne. Réseau d'abord, pour recevoir les mises à jour.
// Augmenter le numéro à chaque changement d'un fichier de la liste.
const CACHE = "lucie-v1";
const SDK = "https://www.gstatic.com/firebasejs/13.5.0";
const FICHIERS = ["./", "index.html", "style.css", "app.js", "store.js", "nouveautes.js", "f1.js", "dessin.js", "lego.js", "../firebase-config.js",
  "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "installer.html", "../installer.js",
  `${SDK}/firebase-app.js`, `${SDK}/firebase-auth.js`, `${SDK}/firebase-firestore.js`];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

// On ne supprime que les anciens caches de CETTE app : Nous Deux a les siens à la même adresse.
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c.startsWith("lucie-") && c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()),
));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const aNous = url.origin === location.origin || e.request.url.startsWith(SDK);
  if (e.request.method !== "GET" || !aNous) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((rep) => {
        if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); }
        return rep;
      })
      .catch(() => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }))),
  );
});
