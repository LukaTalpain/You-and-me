// Recherche de boîtes Lego avec Rebrickable (gratuit, noms en anglais). Même principe que rawg.js dans Nous Deux.
// Colle la clé entre les guillemets (rebrickable.com > compte > Settings > API). Elle ne sert qu'à lire le catalogue.
export const REBRICKABLE_CLE = "2b84bf8140f88827b59dbdcb1881fbf6";
export const actif = REBRICKABLE_CLE !== "A_REMPLACER";

async function appel(chemin, params = {}, signal) {
  const url = new URL("https://rebrickable.com/api/v3/lego/" + chemin);
  url.search = new URLSearchParams({ key: REBRICKABLE_CLE, ...params });
  const rep = await fetch(url, { signal });
  if (rep.status === 404) return null;
  if (!rep.ok) throw new Error("Rebrickable " + rep.status);
  return rep.json();
}
const boite = (s) => ({ num: s.set_num, titre: s.name, annee: s.year, pieces: s.num_parts, image: s.set_img_url || "", theme: s.theme_id });

// Au plus 20 boîtes, les plus récentes en premier. Un numéro (« 42141 ») va droit à la boîte.
export async function chercher(texte, signal) {
  const t = texte.trim();
  if (/^\d{3,7}(-\d+)?$/.test(t)) {
    const s = await appel(`sets/${t.includes("-") ? t : t + "-1"}/`, {}, signal);
    if (s) return [boite(s)];
  }
  // min_parts : écarte les porte-clés, livres et autres objets sans briques.
  const r = await appel("sets/", { search: t, page_size: "20", min_parts: "5", ordering: "-year" }, signal);
  return (r?.results || []).map(boite);
}
export const theme = async (id) => (await appel(`themes/${id}/`))?.name || "";
export const figurines = async (num) => ((await appel(`sets/${num}/minifigs/`))?.results || []).map((f) => ({ nom: f.set_name, nombre: f.quantity, image: f.set_img_url || "" }));
// Autres modèles inventés par des fans, faisables avec les pièces de cette boîte.
export const autresModeles = async (num) => ((await appel(`sets/${num}/alternates/`, { page_size: "12" }))?.results || []).map((m) => ({ nom: m.name, pieces: m.num_parts, image: m.moc_img_url || "", lien: m.moc_url, auteur: m.designer_name }));
// Page officielle LEGO avec le manuel en PDF.
export const lienManuel = (num) => "https://www.lego.com/fr-fr/service/buildinginstructions/" + encodeURIComponent(num.replace(/-\d+$/, ""));
