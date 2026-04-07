import { NextRequest, NextResponse } from "next/server";
import type { Platform, VideoResult } from "@/lib/types";
import { searchYouTube } from "@/lib/youtube";
import { searchTikTok } from "@/lib/tiktok";

export type { VideoResult, Platform } from "@/lib/types";

const ALL_PLATFORMS: Platform[] = ["youtube", "tiktok"];

const fetchers: Record<Platform, (query: string) => Promise<VideoResult[]>> = {
  youtube: searchYouTube,
  tiktok: searchTikTok,
};

function interleave(groups: VideoResult[][]): VideoResult[] {
  const result: VideoResult[] = [];
  const maxLen = Math.max(...groups.map((g) => g.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const group of groups) {
      if (i < group.length) {
        result.push(group[i]);
      }
    }
  }
  return result;
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    ingredients: string;
    platforms?: Platform[];
  };

  const { ingredients } = body;

  if (!ingredients?.trim()) {
    return NextResponse.json(
      { error: "Ingredients are required" },
      { status: 400 }
    );
  }

  const platforms = (body.platforms ?? ALL_PLATFORMS).filter((p) =>
    ALL_PLATFORMS.includes(p)
  );

  if (platforms.length === 0) {
    return NextResponse.json(
      { error: "At least one platform must be selected" },
      { status: 400 }
    );
  }

  const parsed = ingredients
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const query = `${parsed.join(" ")} recipe`;

  const results = await Promise.allSettled(
    platforms.map((p) => fetchers[p](query))
  );

  const groups = results.map((r) =>
    r.status === "fulfilled" ? r.value : []
  );

  const videos = interleave(groups);

  if (videos.length === 0) {
    return NextResponse.json(
      { error: "No videos found. Try different ingredients!" },
      { status: 200 }
    );
  }

  return NextResponse.json({ videos });
}
