import {
  allIngredientsMatch,
  matchesKOfN,
} from "./filter";
import { shouldRetryWithSimplifiedIngredients, simplifyIngredientsList } from "./ingredients";
import { buildLooseQuery, buildStrictQuery } from "./query";
import type { PlatformSearchResult, VideoResult } from "./types";

interface YouTubeSearchItem {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      high?: { url: string };
      medium?: { url: string };
      default?: { url: string };
    };
  };
}

/**
 * Batch-fetch full video descriptions for a list of YouTube video IDs.
 * Uses the Videos API (1 quota unit) instead of Search (100 units).
 */
export async function fetchYouTubeDescriptions(
  videoIds: string[]
): Promise<Map<string, string>> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || apiKey === "YOUR_API_KEY_HERE" || videoIds.length === 0) {
    return new Map();
  }

  try {
    const params = new URLSearchParams({
      part: "snippet",
      id: videoIds.join(","),
      key: apiKey,
    });

    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?${params}`
    );

    if (!res.ok) {
      console.error("YouTube Videos API error:", res.status);
      return new Map();
    }

    const data = await res.json();
    const map = new Map<string, string>();

    for (const item of data.items ?? []) {
      map.set(item.id, item.snippet?.description ?? "");
    }

    return map;
  } catch (err) {
    console.error("YouTube description fetch failed:", err);
    return new Map();
  }
}

async function searchYouTubeByQuery(
  query: string,
  apiParams: "strict" | "relaxed" = "strict"
): Promise<VideoResult[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || apiKey === "YOUR_API_KEY_HERE") {
    console.warn("YouTube API key is not configured, skipping YouTube search");
    return [];
  }

  const params = new URLSearchParams({
    part: "snippet",
    q: query,
    type: "video",
    maxResults: "30",
    order: "relevance",
    key: apiKey,
    relevanceLanguage: "en",
    regionCode: "US",
  });

  if (apiParams === "strict") {
    params.set("videoDuration", "short");
    params.set("videoCategoryId", "26");
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${params}`
    );

    if (!res.ok) {
      const body = await res.text();
      console.error("YouTube API error:", res.status, body);
      return [];
    }

    const data = await res.json();

    return (data.items ?? []).map((item: YouTubeSearchItem) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      thumbnail:
        item.snippet.thumbnails.high?.url ??
        item.snippet.thumbnails.medium?.url ??
        item.snippet.thumbnails.default?.url ??
        "",
      source: "youtube" as const,
    }));
  } catch (err) {
    console.error("YouTube search failed:", err);
    return [];
  }
}

function dedupeById(videos: VideoResult[]): VideoResult[] {
  const seen = new Set<string>();
  return videos.filter((v) => {
    if (seen.has(v.id)) return false;
    seen.add(v.id);
    return true;
  });
}

async function attachDescriptions(
  videos: VideoResult[]
): Promise<VideoResult[]> {
  const ids = videos.map((r) => r.id);
  const descMap = await fetchYouTubeDescriptions(ids);
  return videos.map((r) => ({
    ...r,
    description: descMap.get(r.id) ?? "",
  }));
}

function combinedText(v: VideoResult): string {
  return `${v.title} ${v.description ?? ""}`;
}

async function runYouTubeSearchPipeline(
  ingredients: string[]
): Promise<PlatformSearchResult> {
  let usedLooseQuery = false;

  let results = await searchYouTubeByQuery(
    buildStrictQuery(ingredients),
    "strict"
  );
  console.debug(
    `[FoodyChefs] YouTube API (strict query): ${results.length} items`
  );

  if (results.length === 0) {
    results = await searchYouTubeByQuery(
      buildLooseQuery(ingredients),
      "strict"
    );
    usedLooseQuery = true;
    console.debug(
      `[FoodyChefs] YouTube API (loose query, strict API params): ${results.length} items`
    );
  }

  const withDescriptions = await attachDescriptions(results);
  let filtered = withDescriptions.filter((v) =>
    allIngredientsMatch(ingredients, combinedText(v))
  );
  console.debug(
    `[FoodyChefs] YouTube post strict filter: ${filtered.length} (candidates ${withDescriptions.length})`
  );

  if (filtered.length > 0) {
    return {
      videos: filtered,
      matchMode: usedLooseQuery ? "relaxed" : "strict",
    };
  }

  filtered = withDescriptions.filter((v) =>
    matchesKOfN(ingredients, combinedText(v))
  );
  console.debug(`[FoodyChefs] YouTube post k-of-n filter: ${filtered.length}`);

  if (filtered.length > 0) {
    return { videos: filtered, matchMode: "relaxed" };
  }

  const looseRelaxed = await searchYouTubeByQuery(
    buildLooseQuery(ingredients),
    "relaxed"
  );
  console.debug(
    `[FoodyChefs] YouTube API (loose query, relaxed API params): ${looseRelaxed.length} items`
  );

  const mergedRaw = dedupeById([...results, ...looseRelaxed]);
  const mergedFull = await attachDescriptions(mergedRaw);

  filtered = mergedFull.filter((v) =>
    matchesKOfN(ingredients, combinedText(v))
  );
  console.debug(
    `[FoodyChefs] YouTube after relaxed API + k-of-n: ${filtered.length}`
  );

  if (filtered.length > 0) {
    return { videos: filtered, matchMode: "relaxed" };
  }

  return { videos: [], matchMode: "relaxed" };
}

export async function searchYouTube(
  ingredients: string[]
): Promise<PlatformSearchResult> {
  if (ingredients.length === 0) {
    return { videos: [], matchMode: "strict" };
  }

  const first = await runYouTubeSearchPipeline(ingredients);
  if (first.videos.length > 0) {
    return first;
  }

  if (!shouldRetryWithSimplifiedIngredients(ingredients)) {
    return first;
  }

  const simplified = simplifyIngredientsList(ingredients);
  console.debug(
    `[FoodyChefs] YouTube simplified-ingredient retry: ${JSON.stringify(simplified)}`
  );

  const second = await runYouTubeSearchPipeline(simplified);
  if (second.videos.length === 0) {
    return first;
  }

  return { videos: second.videos, matchMode: "relaxed" };
}
