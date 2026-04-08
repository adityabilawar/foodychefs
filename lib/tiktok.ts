import {
  allIngredientsMatch,
  matchesKOfN,
} from "./filter";
import { shouldRetryWithSimplifiedIngredients, simplifyIngredientsList } from "./ingredients";
import { buildTikTokQuery, buildTikTokQueryLoose } from "./query";
import type { PlatformSearchResult, VideoResult } from "./types";

interface TikTokVideo {
  video_id?: string;
  description?: string;
  author?: string;
  author_name?: string;
  author_id?: string;
  cover?: string;
  download_url?: string;
  unwatermarked_download_url?: string;
  statistics?: {
    number_of_plays?: number;
    number_of_hearts?: number;
  };
}

function dedupeById(videos: VideoResult[]): VideoResult[] {
  const seen = new Set<string>();
  return videos.filter((v) => {
    if (seen.has(v.id)) return false;
    seen.add(v.id);
    return true;
  });
}

function combinedText(v: VideoResult): string {
  return `${v.title} ${v.description ?? ""}`;
}

async function fetchTikTokRaw(query: string): Promise<VideoResult[]> {
  const apiKey = process.env.RAPIDAPI_KEY;
  const apiHost = process.env.TIKTOK_API_HOST;

  if (!apiKey || !apiHost) {
    console.warn(
      "RapidAPI key or TikTok API host not configured, skipping TikTok search"
    );
    return [];
  }

  const url = `https://${apiHost}/search/general/query`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-rapidapi-key": apiKey,
      "x-rapidapi-host": apiHost,
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error("TikTok API error:", res.status, body);
    return [];
  }

  const data = await res.json();
  const videos: TikTokVideo[] = data.videos ?? [];

  return videos
    .filter((v) => v.video_id)
    .map((v) => {
      const fullDesc = v.description ?? "";
      return {
        id: v.video_id!,
        title: (fullDesc || "TikTok Recipe").slice(0, 150),
        description: fullDesc,
        channelTitle: v.author_name ?? v.author ?? "TikTok Creator",
        thumbnail: v.cover ?? "",
        source: "tiktok" as const,
        videoUrl: `https://www.tiktok.com/@${v.author ?? "user"}/video/${v.video_id}`,
        directVideoUrl:
          v.download_url || v.unwatermarked_download_url || undefined,
      };
    });
}

function applyIngredientFilters(
  ingredients: string[],
  rows: VideoResult[]
): PlatformSearchResult | null {
  const strict = rows.filter((v) =>
    allIngredientsMatch(ingredients, combinedText(v))
  );
  if (strict.length > 0) {
    return { videos: strict, matchMode: "strict" };
  }
  const kofn = rows.filter((v) =>
    matchesKOfN(ingredients, combinedText(v))
  );
  if (kofn.length > 0) {
    return { videos: kofn, matchMode: "relaxed" };
  }
  return null;
}

async function runTikTokSearchPipeline(
  ingredients: string[]
): Promise<PlatformSearchResult> {
  let rows = await fetchTikTokRaw(buildTikTokQuery(ingredients));
  console.debug(`[FoodyChefs] TikTok API (hashtags): ${rows.length} items`);

  let out = applyIngredientFilters(ingredients, rows);
  if (out) {
    return out;
  }

  const rowsLoose = await fetchTikTokRaw(buildTikTokQueryLoose(ingredients));
  console.debug(
    `[FoodyChefs] TikTok API (no hashtags): ${rowsLoose.length} items`
  );

  const merged = dedupeById([...rows, ...rowsLoose]);
  out = applyIngredientFilters(ingredients, merged);
  if (out) {
    return out;
  }

  return { videos: [], matchMode: "strict" };
}

export async function searchTikTok(
  ingredients: string[]
): Promise<PlatformSearchResult> {
  if (ingredients.length === 0) {
    return { videos: [], matchMode: "strict" };
  }

  try {
    const first = await runTikTokSearchPipeline(ingredients);
    if (first.videos.length > 0) {
      return first;
    }

    if (!shouldRetryWithSimplifiedIngredients(ingredients)) {
      return first;
    }

    const simplified = simplifyIngredientsList(ingredients);
    console.debug(
      `[FoodyChefs] TikTok simplified-ingredient retry: ${JSON.stringify(simplified)}`
    );

    const second = await runTikTokSearchPipeline(simplified);
    if (second.videos.length === 0) {
      return first;
    }

    return { videos: second.videos, matchMode: "relaxed" };
  } catch (err) {
    console.error("TikTok search failed:", err);
    return { videos: [], matchMode: "strict" };
  }
}
