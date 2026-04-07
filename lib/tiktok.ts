import type { VideoResult } from "./types";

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

export async function searchTikTok(query: string): Promise<VideoResult[]> {
  const apiKey = process.env.RAPIDAPI_KEY;
  const apiHost = process.env.TIKTOK_API_HOST;

  if (!apiKey || !apiHost) {
    console.warn(
      "RapidAPI key or TikTok API host not configured, skipping TikTok search"
    );
    return [];
  }

  try {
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
      .map((v) => ({
        id: v.video_id!,
        title: (v.description || "TikTok Recipe").slice(0, 150),
        channelTitle: v.author_name ?? v.author ?? "TikTok Creator",
        thumbnail: v.cover ?? "",
        source: "tiktok" as const,
        videoUrl: `https://www.tiktok.com/@${v.author ?? "user"}/video/${v.video_id}`,
        directVideoUrl: v.download_url || v.unwatermarked_download_url || undefined,
      }));
  } catch (err) {
    console.error("TikTok search failed:", err);
    return [];
  }
}
