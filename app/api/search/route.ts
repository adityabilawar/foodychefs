import { NextRequest, NextResponse } from "next/server";
import { withTimeout } from "@/lib/async";
import type { MatchMode, Platform, VideoResult } from "@/lib/types";
import { scoreResult } from "@/lib/rank";
import { searchYouTube } from "@/lib/youtube";
import { searchTikTok } from "@/lib/tiktok";

export type { VideoResult, Platform, MatchMode } from "@/lib/types";

const ALL_PLATFORMS: Platform[] = ["youtube", "tiktok"];

/** YouTube may run several search + videos.list calls in fallback tiers. */
const FETCH_TIMEOUT_MS = 15_000;

const fetchers = {
  youtube: searchYouTube,
  tiktok: searchTikTok,
} as const;

export async function POST(req: NextRequest) {
  // #region agent log
  fetch("http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "34f5a0",
    },
    body: JSON.stringify({
      sessionId: "34f5a0",
      location: "app/api/search/route.ts:POST:entry",
      message: "search POST entered",
      data: {},
      timestamp: Date.now(),
      hypothesisId: "H1",
    }),
  }).catch(() => {});
  // #endregion

  let body: { ingredients: string; platforms?: Platform[] };
  try {
    body = (await req.json()) as { ingredients: string; platforms?: Platform[] };
  } catch (parseErr) {
    // #region agent log
    fetch("http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "34f5a0",
      },
      body: JSON.stringify({
        sessionId: "34f5a0",
        location: "app/api/search/route.ts:POST:json",
        message: "req.json failed",
        data: { err: String(parseErr) },
        timestamp: Date.now(),
        hypothesisId: "H1",
      }),
    }).catch(() => {});
    // #endregion
    throw parseErr;
  }

  try {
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

  const results = await Promise.allSettled(
    platforms.map((p) =>
      withTimeout(fetchers[p](parsed), FETCH_TIMEOUT_MS)
    )
  );

  // #region agent log
  fetch("http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "34f5a0",
    },
    body: JSON.stringify({
      sessionId: "34f5a0",
      location: "app/api/search/route.ts:POST:settled",
      message: "platform fetches settled",
      data: {
        platforms,
        parsedLen: parsed.length,
        settled: results.map((r, i) => ({
          platform: platforms[i],
          status: r.status,
          reason:
            r.status === "rejected" ? String((r as PromiseRejectedResult).reason) : undefined,
          videoCount:
            r.status === "fulfilled" ? r.value.videos.length : undefined,
        })),
      },
      timestamp: Date.now(),
      hypothesisId: "H2",
    }),
  }).catch(() => {});
  // #endregion

  let matchMode: MatchMode = "strict";
  const merged: VideoResult[] = [];

  for (const r of results) {
    if (r.status === "fulfilled") {
      merged.push(...r.value.videos);
      if (r.value.matchMode === "relaxed") {
        matchMode = "relaxed";
      }
    }
  }

  const ranked = merged
    .map((v) => ({ video: v, score: scoreResult(v, parsed) }))
    .sort((a, b) => b.score - a.score)
    .map(({ video }) => video);

  if (ranked.length === 0) {
    // #region agent log
    fetch("http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "34f5a0",
      },
      body: JSON.stringify({
        sessionId: "34f5a0",
        location: "app/api/search/route.ts:POST:empty",
        message: "returning no videos",
        data: { mergedBeforeRank: merged.length },
        timestamp: Date.now(),
        hypothesisId: "H2",
      }),
    }).catch(() => {});
    // #endregion
    return NextResponse.json(
      { error: "No videos found. Try different ingredients!" },
      { status: 200 }
    );
  }

  // #region agent log
  fetch("http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "34f5a0",
    },
    body: JSON.stringify({
      sessionId: "34f5a0",
      location: "app/api/search/route.ts:POST:success",
      message: "returning videos",
      data: { count: ranked.length, matchMode },
      timestamp: Date.now(),
      hypothesisId: "H5",
    }),
  }).catch(() => {});
  // #endregion
  return NextResponse.json({ videos: ranked, matchMode });
  } catch (routeErr) {
    // #region agent log
    fetch("http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "34f5a0",
      },
      body: JSON.stringify({
        sessionId: "34f5a0",
        location: "app/api/search/route.ts:POST:catch",
        message: "route threw",
        data: { err: String(routeErr) },
        timestamp: Date.now(),
        hypothesisId: "H3",
      }),
    }).catch(() => {});
    // #endregion
    throw routeErr;
  }
}
