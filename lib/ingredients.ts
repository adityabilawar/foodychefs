/** Single-word modifiers that rarely appear in video metadata; skipped when matching. */
export const OPTIONAL_INGREDIENT_MODIFIERS = new Set([
  "fresh",
  "organic",
  "dried",
  "frozen",
  "raw",
  "ripe",
]);

/**
 * Retailers, brands, and generic shopping-context tokens stripped before matching.
 * Do not add words that define *what* the food is (e.g. canned, jarred, boxed)—those
 * often appear in titles/descriptions and should stay in the normalized phrase.
 */
export const INGREDIENT_NOISE_WORDS = new Set([
  "costco",
  "kirkland",
  "walmart",
  "target",
  "aldi",
  "sams",
  "sam's",
  "publix",
  "safeway",
  "kroger",
  "heb",
  "trader",
  "joe's",
  "joes",
  "store-bought",
  "storebought",
  "generic",
  "brand",
  "imitation",
  "pre-cooked",
  "precooked",
  "leftover",
  "leftovers",
]);

/** Bidirectional synonym pairs (both directions expanded in matching). */
const SYNONYM_PAIRS: [string, string][] = [
  ["cilantro", "coriander"],
  ["eggplant", "aubergine"],
  ["zucchini", "courgette"],
  ["scallion", "green onion"],
  ["scallion", "spring onion"],
  ["garbanzo", "chickpea"],
];

const synonymNeighbors = new Map<string, Set<string>>();

for (const [a, b] of SYNONYM_PAIRS) {
  if (!synonymNeighbors.has(a)) synonymNeighbors.set(a, new Set());
  if (!synonymNeighbors.has(b)) synonymNeighbors.set(b, new Set());
  synonymNeighbors.get(a)!.add(b);
  synonymNeighbors.get(b)!.add(a);
}

export function expandIngredientVariants(ingredientLower: string): string[] {
  const variants = new Set<string>([ingredientLower]);
  const neighbors = synonymNeighbors.get(ingredientLower);
  if (neighbors) {
    for (const n of neighbors) {
      variants.add(n);
    }
  }
  return [...variants];
}

/**
 * Drop noise tokens from an ingredient phrase; used before matching against titles/descriptions.
 * If nothing would remain, returns the original lowercased phrase so matching still behaves.
 */
export function normalizeIngredientPhrase(ingredient: string): string {
  const raw = ingredient.toLowerCase().trim().replace(/\s+/g, " ");
  if (!raw) return "";
  const tokens = raw.split(/[\s,]+/).filter(Boolean);
  const kept = tokens.filter(
    (t) =>
      !INGREDIENT_NOISE_WORDS.has(t) && !OPTIONAL_INGREDIENT_MODIFIERS.has(t)
  );
  if (kept.length === 0) return raw;
  return kept.join(" ");
}

export function simplifyIngredientsList(ingredients: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const ing of ingredients) {
    const s = normalizeIngredientPhrase(ing);
    if (!s) continue;
    if (!seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

/** True when simplified list differs from raw input (noise stripped and/or duplicates merged). */
export function shouldRetryWithSimplifiedIngredients(ingredients: string[]): boolean {
  const simplified = simplifyIngredientsList(ingredients);
  if (simplified.length === 0) return false;
  const anyPhraseStripped = ingredients.some((ing) => {
    const n = normalizeIngredientPhrase(ing);
    const raw = ing.toLowerCase().trim().replace(/\s+/g, " ");
    return n !== raw;
  });
  const dedupedShorter = simplified.length < ingredients.length;
  return anyPhraseStripped || dedupedShorter;
}

export function filterIngredientsForMatching(ingredients: string[]): string[] {
  const filtered = ingredients.filter(
    (i) => !OPTIONAL_INGREDIENT_MODIFIERS.has(i.toLowerCase().trim())
  );
  return filtered.length > 0 ? filtered : ingredients;
}
