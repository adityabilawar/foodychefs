import {
  expandIngredientVariants,
  filterIngredientsForMatching,
  normalizeIngredientPhrase,
} from "./ingredients";

function textIncludesVariant(normalizedText: string, variant: string): boolean {
  if (!variant) return false;
  if (normalizedText.includes(variant)) return true;
  if (variant.length > 1) {
    if (normalizedText.includes(variant + "s")) return true;
    if (normalizedText.includes(variant + "es")) return true;
  }
  return false;
}

/**
 * For multi-word ingredients, require either the full phrase (or synonym variant)
 * or a high fraction of tokens (e.g. "canned chicken breast" without "chunks" in copy).
 */
export function singleIngredientMatches(
  normalizedText: string,
  ingredient: string
): boolean {
  const phrase = normalizeIngredientPhrase(ingredient);
  const base = phrase.toLowerCase();
  const variants = expandIngredientVariants(base);
  if (variants.some((v) => textIncludesVariant(normalizedText, v))) {
    return true;
  }
  const tokens = base.split(/\s+/).filter(Boolean);
  if (tokens.length < 2) {
    return false;
  }
  const k = Math.max(1, Math.ceil(tokens.length * 0.75));
  const matched = tokens.filter((t) =>
    textIncludesVariant(normalizedText, t)
  ).length;
  return matched >= k;
}

export function allIngredientsMatch(
  ingredients: string[],
  text: string
): boolean {
  const normalized = text.toLowerCase();
  const ings = filterIngredientsForMatching(ingredients);
  return ings.every((ing) => singleIngredientMatches(normalized, ing));
}

export function countMatchingIngredients(
  ingredients: string[],
  text: string
): number {
  const normalized = text.toLowerCase();
  const ings = filterIngredientsForMatching(ingredients);
  return ings.filter((ing) => singleIngredientMatches(normalized, ing)).length;
}

export function kOfNThreshold(n: number): number {
  if (n <= 0) return 0;
  return Math.max(1, Math.ceil(n * 0.8));
}

export function matchesKOfN(ingredients: string[], text: string): boolean {
  const ings = filterIngredientsForMatching(ingredients);
  if (ings.length === 0) return true;
  const k = kOfNThreshold(ings.length);
  return countMatchingIngredients(ingredients, text) >= k;
}
