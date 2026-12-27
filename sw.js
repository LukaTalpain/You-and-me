// Garde l'app disponible hors ligne. Réseau d'abord, pour recevoir les mises à jour.
const CACHE = "nous2-v38";
const SDK = "https://www.gstatic.com/firebasejs/13.5.0";
const FICHIERS = ["./", "index.html", "style.css", "app.js", "cadeaux.js", "gestes.js", "tmdb.js", "rawg.js", "coeur.js", "repas.js", "position.js", "store.js", "firebase-config.js",
  "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png",
  "installer.html", "installer.js",
  `${SDK}/firebase-app.js`, `${SDK}/firebase-auth.js`, `${SDK}/firebase-firestore.js`];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

// Supprime les anciennes versions du cache de CETTE app (jamais celui de lucie/, même adresse), puis prend la main sur les pages ouvertes.
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c.startsWith("nous2-") && c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()),
));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const aNous = url.origin === location.origin || e.request.url.startsWith(SDK);
  if (e.request.method !== "GET" || !aNous) return;
  // Firebase (version fixe dans l'adresse) et images : la copie du téléphone d'abord, c'est instantané.
  // Une image modifiée arrive avec le numéro de CACHE suivant.
  if (e.request.url.startsWith(SDK) || url.pathname.endsWith(".png")) {
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((rep) => {
      if (rep.ok) c.put(e.request, rep.clone());
      return rep;
    })));
    return;
  }
  e.respondWith(
    // "no-cache" : on redemande toujours au serveur la dernière version (GitHub garde sinon une copie 10 minutes).
    fetch(e.request, { cache: "no-cache" })
      .then((rep) => {
        if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); }
        return rep;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
