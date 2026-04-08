import { normalizeIngredientPhrase } from "./ingredients";

/**
 * Search `q` text: retailer noise stripped, no heavy quoting (long quoted phrases
 * kill YouTube recall; post-filters enforce relevance).
 */
export function buildStrictQuery(ingredients: string[]): string {
  const terms = ingredients
    .map((i) => normalizeIngredientPhrase(i))
    .filter(Boolean);
  return terms.join(" ") + " recipe";
}

export function buildLooseQuery(ingredients: string[]): string {
  const terms = ingredients
    .map((i) => normalizeIngredientPhrase(i))
    .filter(Boolean);
  return terms.join(" ") + " recipe";
}

export function buildTikTokQuery(ingredients: string[]): string {
  const terms = ingredients
    .map((i) => normalizeIngredientPhrase(i))
    .filter(Boolean);
  return terms.join(" ") + " recipe #cooking #food";
}

/** Same as loose text search without hashtag suffix (fallback when results are empty). */
export function buildTikTokQueryLoose(ingredients: string[]): string {
  const terms = ingredients
    .map((i) => normalizeIngredientPhrase(i))
    .filter(Boolean);
  return terms.join(" ") + " recipe";
}
