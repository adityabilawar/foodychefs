import type { VideoResult } from "./types";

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

export async function searchYouTube(query: string): Promise<VideoResult[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || apiKey === "YOUR_API_KEY_HERE") {
    console.warn("YouTube API key is not configured, skipping YouTube search");
    return [];
  }

  const params = new URLSearchParams({
    part: "snippet",
    q: query,
    type: "video",
    videoDuration: "short",
    maxResults: "20",
    order: "relevance",
    key: apiKey,
  });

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
