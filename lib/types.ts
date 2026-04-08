export type Platform = "youtube" | "tiktok";

/** Whether every ingredient matched in metadata (strict) or fallback tiers were used (relaxed). */
export type MatchMode = "strict" | "relaxed";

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

export interface PlatformSearchResult {
  videos: VideoResult[];
  matchMode: MatchMode;
}

export interface SavedRecipe extends VideoResult {
  savedAt: number;
}
