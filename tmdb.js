// Recherche de films et séries avec TMDB (themoviedb.org).
// Colle ta clé TMDB entre les guillemets : la "Clé d'API" (courte) ou le "Jeton d'accès en lecture" (très long).
export const TMDB_CLE = "7a8cc76effd4effddcc1ec34c5d3a22c";

export const actif = TMDB_CLE !== "A_REMPLACER" && TMDB_CLE.trim() !== "";
const IMAGES = "https://image.tmdb.org/t/p/w185";

// Renvoie au plus 6 résultats : { tmdbId, tmdbType, titre, annee, poster, genre }
export async function chercher(texte, signal) {
  const url = new URL("https://api.themoviedb.org/3/search/multi");
  url.search = new URLSearchParams({ query: texte, language: "fr-FR", include_adult: "false", page: "1" });
  const options = { signal, headers: { accept: "application/json" } };
  if (TMDB_CLE.startsWith("eyJ")) options.headers.Authorization = "Bearer " + TMDB_CLE; // jeton long
  else url.searchParams.set("api_key", TMDB_CLE);                                       // clé courte
  const rep = await fetch(url, options);
  if (!rep.ok) throw new Error("TMDB " + rep.status);
  const { results = [] } = await rep.json();
  return results
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .slice(0, 6)
    .map((r) => ({
      tmdbId: r.id,
      tmdbType: r.media_type,
      titre: r.title || r.name || "",
      annee: (r.release_date || r.first_air_date || "").slice(0, 4),
      poster: r.poster_path ? IMAGES + r.poster_path : "",
      genre: r.media_type === "tv" ? "Série" : "Film",
    }));
}
