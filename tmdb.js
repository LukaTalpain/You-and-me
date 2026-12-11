// Recherche de films et séries avec TMDB (themoviedb.org).
// Colle ta clé TMDB entre les guillemets : la "Clé d'API" (courte) ou le "Jeton d'accès en lecture" (très long).
export const TMDB_CLE = "7a8cc76effd4effddcc1ec34c5d3a22c";

export const actif = TMDB_CLE !== "A_REMPLACER" && TMDB_CLE.trim() !== "";
const IMAGES = "https://image.tmdb.org/t/p/w185";
export const GRANDE = (poster) => (poster || "").replace("/w185/", "/w500/");
const LOGOS = "https://image.tmdb.org/t/p/w92";

async function appel(chemin, params = {}, signal) {
  const url = new URL("https://api.themoviedb.org/3/" + chemin);
  url.search = new URLSearchParams({ language: "fr-FR", ...params });
  const options = { signal, headers: { accept: "application/json" } };
  if (TMDB_CLE.startsWith("eyJ")) options.headers.Authorization = "Bearer " + TMDB_CLE; // jeton long
  else url.searchParams.set("api_key", TMDB_CLE);                                       // clé courte
  const rep = await fetch(url, options);
  if (!rep.ok) throw new Error("TMDB " + rep.status);
  return rep.json();
}

// Nettoie un texte collé depuis Notes : espaces invisibles, apostrophes courbes, espaces en trop.
export const nettoyer = (t) => (t || "")
  .replace(/[​-‍⁠﻿]/g, "")
  .replace(/[  -   　\s]+/g, " ")
  .replace(/[’‘`´]/g, "'").replace(/[“”«»]/g, "\"")
  .trim();
// Sans accents, en minuscules : « Sébastien » = « sebastien ».
export const simple = (t) => nettoyer(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const versFiche = (r) => ({
  tmdbId: r.id,
  tmdbType: r.media_type,
  titre: r.title || r.name || "",
  annee: (r.release_date || r.first_air_date || "").slice(0, 4),
  poster: r.poster_path ? IMAGES + r.poster_path : "",
  genre: r.media_type === "tv" ? "Série" : "Film",
});

async function une(texte, signal) {
  const { results = [] } = await appel("search/multi", { query: texte, include_adult: "false", page: "1" }, signal);
  return results.filter((r) => r.media_type === "movie" || r.media_type === "tv");
}

// Renvoie au plus 8 résultats : { tmdbId, tmdbType, titre, annee, poster, genre }
// Si rien n'est trouvé, on réessaie sans accents, puis en enlevant les derniers mots
// (« Zodiac de David Fincher » → « Zodiac »).
export async function chercher(texte, signal) {
  const propre = nettoyer(texte);
  const essais = [propre];
  const sansAccents = propre.normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (sansAccents !== propre) essais.push(sansAccents);
  const mots = propre.split(" ");
  for (let n = mots.length - 1; n >= 1; n--) essais.push(mots.slice(0, n).join(" "));
  for (const essai of [...new Set(essais)]) {
    if (essai.length < 2) continue;
    const r = await une(essai, signal);
    if (r.length) return r.slice(0, 8).map(versFiche);
  }
  return [];
}

// Détails d'un film : la saga (trilogie…) à laquelle il appartient.
export async function saga(tmdbId) {
  const d = await appel("movie/" + tmdbId);
  return d.belongs_to_collection ? { id: d.belongs_to_collection.id, nom: d.belongs_to_collection.name } : null;
}

// Où regarder en France (données JustWatch via TMDB). Seulement des services légaux.
export async function plateformes(tmdbType, tmdbId) {
  const { results = {} } = await appel(`${tmdbType === "tv" ? "tv" : "movie"}/${tmdbId}/watch/providers`, {});
  const fr = results.FR || {};
  const liste = (cle) => (fr[cle] || []).map((p) => ({ nom: p.provider_name, logo: p.logo_path ? LOGOS + p.logo_path : "" }));
  const vus = new Set();
  const sansDoublon = (l) => l.filter((p) => !vus.has(p.nom) && vus.add(p.nom));
  return {
    lien: fr.link || "",
    gratuit: sansDoublon([...liste("free"), ...liste("ads")]),
    abonnement: sansDoublon(liste("flatrate")),
    location: sansDoublon([...liste("rent"), ...liste("buy")]),
  };
}
