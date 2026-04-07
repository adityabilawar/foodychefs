import { NextRequest, NextResponse } from "next/server";

export interface VideoResult {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
}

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

export async function POST(req: NextRequest) {
  const { ingredients } = (await req.json()) as { ingredients: string };

  if (!ingredients?.trim()) {
    return NextResponse.json(
      { error: "Ingredients are required" },
      { status: 400 }
    );
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || apiKey === "YOUR_API_KEY_HERE") {
    return NextResponse.json(
      { error: "YouTube API key is not configured" },
      { status: 500 }
    );
  }

  // Parse ingredients: split by commas, trim, remove empty entries
  const parsed = ingredients
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  // Build a clean search query: "chicken garlic lemon recipe"
  // This matches YouTube's best search formula for ingredient-based recipes
  const query = `${parsed.join(" ")} recipe`;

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
      return NextResponse.json(
        { error: "YouTube API request failed" },
        { status: 502 }
      );
    }

    const data = await res.json();

    const videos: VideoResult[] = (data.items ?? []).map(
      (item: YouTubeSearchItem) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        thumbnail:
          item.snippet.thumbnails.high?.url ??
          item.snippet.thumbnails.medium?.url ??
          item.snippet.thumbnails.default?.url ??
          "",
      })
    );

    return NextResponse.json({ videos });
  } catch (err) {
    console.error("Search failed:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
