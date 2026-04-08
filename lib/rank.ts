import { countMatchingIngredients, singleIngredientMatches } from "./filter";
import { filterIngredientsForMatching } from "./ingredients";
import type { VideoResult } from "./types";

export function scoreResult(
  video: VideoResult,
  ingredients: string[]
): number {
  const text = `${video.title} ${video.description ?? ""}`;
  const matchCount = countMatchingIngredients(ingredients, text);
  const titleLower = video.title.toLowerCase();
  const ings = filterIngredientsForMatching(ingredients);
  const titleBonus = ings.filter((ing) =>
    singleIngredientMatches(titleLower, ing)
  ).length;
  return matchCount * 10 + titleBonus * 5;
}
