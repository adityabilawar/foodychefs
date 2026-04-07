export type Platform = "youtube" | "tiktok";

export interface VideoResult {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  source: Platform;
  videoUrl?: string;
  directVideoUrl?: string;
  description?: string;
  additionalIngredients?: string[];
}

export interface SavedRecipe extends VideoResult {
  savedAt: number;
}
