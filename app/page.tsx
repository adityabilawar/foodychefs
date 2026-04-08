"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import SearchBar from "@/components/SearchBar";
import VideoFeed from "@/components/VideoFeed";
import { useSavedRecipes } from "@/lib/useSavedRecipes";
import type { VideoResult, Platform, MatchMode } from "@/lib/types";

export default function Home() {
  const [videos, setVideos] = useState<VideoResult[]>([]);
  const [matchMode, setMatchMode] = useState<MatchMode | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showFeed, setShowFeed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { savedRecipes, count: savedCount } = useSavedRecipes();
  const [showSavedFeed, setShowSavedFeed] = useState(false);
  const [savedFeedIndex, setSavedFeedIndex] = useState(0);

  useEffect(() => setMounted(true), []);

  async function handleSearch(ingredients: string, platforms?: Platform[]) {
    setLoading(true);
    setError(null);
    setMatchMode(undefined);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients, platforms }),
      });

      // #region agent log
      fetch("http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "34f5a0",
        },
        body: JSON.stringify({
          sessionId: "34f5a0",
          location: "app/page.tsx:handleSearch:afterFetch",
          message: "search response headers",
          data: { ok: res.ok, status: res.status },
          timestamp: Date.now(),
          hypothesisId: "H5",
        }),
      }).catch(() => {});
      // #endregion

      let data: {
        videos?: VideoResult[];
        error?: string;
        matchMode?: string;
      };
      try {
        data = await res.json();
      } catch (jsonErr) {
        // #region agent log
        fetch(
          "http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Debug-Session-Id": "34f5a0",
            },
            body: JSON.stringify({
              sessionId: "34f5a0",
              location: "app/page.tsx:handleSearch:jsonFail",
              message: "res.json failed",
              data: { err: String(jsonErr) },
              timestamp: Date.now(),
              hypothesisId: "H4",
            }),
          }
        ).catch(() => {});
        // #endregion
        throw jsonErr;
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
          location: "app/page.tsx:handleSearch:parsed",
          message: "search body parsed",
          data: {
            videoLen: data.videos?.length ?? 0,
            hasErrorField: Boolean(data.error),
            errorPreview: data.error?.slice?.(0, 80),
          },
          timestamp: Date.now(),
          hypothesisId: "H2-H5",
        }),
      }).catch(() => {});
      // #endregion

      if (!res.ok) {
        setError(data.error ?? "Search failed");
        return;
      }

      if (!data.videos?.length) {
        setError(data.error ?? "No videos found. Try different ingredients!");
        return;
      }

      setVideos(data.videos);
      setMatchMode(data.matchMode === "relaxed" ? "relaxed" : "strict");
      setQuery(ingredients);
      setShowFeed(true);
    } catch (err) {
      // #region agent log
      fetch("http://127.0.0.1:7649/ingest/08d3624c-d5f7-414f-86aa-68c3f78d6d0a", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "34f5a0",
        },
        body: JSON.stringify({
          sessionId: "34f5a0",
          location: "app/page.tsx:handleSearch:catch",
          message: "handleSearch catch",
          data: { err: String(err) },
          timestamp: Date.now(),
          hypothesisId: "H1-H4",
        }),
      }).catch(() => {});
      // #endregion
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleBack() {
    setShowFeed(false);
  }

  if (showSavedFeed && savedRecipes.length > 0) {
    return (
      <VideoFeed
        videos={savedRecipes}
        onBack={() => setShowSavedFeed(false)}
        query="Saved Recipes"
        initialIndex={Math.min(savedFeedIndex, savedRecipes.length - 1)}
      />
    );
  }

  if (showFeed && videos.length > 0) {
    return (
      <VideoFeed
        videos={videos}
        onBack={handleBack}
        query={query}
        matchMode={matchMode}
      />
    );
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 px-4 font-sans dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
      {/* Saved recipes link */}
      {mounted && savedCount > 0 && (
        <Link
          href="/saved"
          className="fixed top-4 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-white/80 backdrop-blur-sm border border-orange-200 px-4 py-2 text-sm font-medium text-orange-600 shadow-sm transition-all hover:bg-orange-50 hover:border-orange-300 dark:bg-zinc-900/80 dark:border-orange-800 dark:text-orange-400 dark:hover:bg-zinc-800/80"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
          </svg>
          Saved
          <span className="rounded-full bg-orange-500 px-2 py-0.5 text-xs text-white">
            {savedCount}
          </span>
        </Link>
      )}

      <main className="flex flex-col items-center gap-8 w-full max-w-2xl text-center">
        {/* Logo / Branding */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500 shadow-lg shadow-orange-500/25">
            <svg
              className="h-9 w-9 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.047 8.287 8.287 0 009 9.601a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 18a3.75 3.75 0 00.495-7.468 5.99 5.99 0 00-1.925 3.547 5.975 5.975 0 01-2.133-1.001A3.75 3.75 0 0012 18z"
              />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-5xl">
            FoodyChefs
          </h1>
          <p className="text-lg text-zinc-500 dark:text-zinc-400 max-w-md">
            Enter your ingredients and discover short cooking videos instantly
          </p>
        </div>

        {/* Search */}
        <SearchBar onSearch={handleSearch} loading={loading} />

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Hints */}
        <div className="flex flex-wrap justify-center gap-2 mt-2">
          {[
            "chicken, garlic",
            "pasta, tomato",
            "salmon, lemon",
            "tofu, ginger",
          ].map((hint) => (
            <button
              key={hint}
              onClick={() => handleSearch(hint)}
              disabled={loading}
              className="rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-sm text-zinc-600 transition-all hover:border-orange-300 hover:text-orange-600 active:scale-95 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-orange-500 dark:hover:text-orange-400"
            >
              {hint}
            </button>
          ))}
        </div>

        {/* Saved Recipes Section */}
        {mounted && savedCount > 0 && (
          <div className="w-full mt-4">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-200">
                Saved Recipes
              </h2>
              <Link
                href="/saved"
                className="text-sm text-orange-500 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
              >
                View all ({savedCount})
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {savedRecipes.slice(0, 6).map((recipe, i) => (
                <button
                  key={`${recipe.source}-${recipe.id}`}
                  onClick={() => {
                    setSavedFeedIndex(i);
                    setShowSavedFeed(true);
                  }}
                  className="group relative overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800 text-left transition-all hover:ring-2 hover:ring-orange-400 active:scale-[0.97]"
                >
                  <div className="aspect-video relative">
                    <img
                      src={recipe.thumbnail}
                      alt={recipe.title}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-2">
                      <p className="text-[11px] font-medium text-white line-clamp-2 leading-tight drop-shadow">
                        {recipe.title}
                      </p>
                    </div>
                    <span
                      className={`absolute top-1.5 right-1.5 rounded-full ${
                        recipe.source === "youtube" ? "bg-red-600" : "bg-black"
                      } px-1.5 py-0.5 text-[9px] font-semibold text-white`}
                    >
                      {recipe.source === "youtube" ? "YT" : "TT"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Footer hint */}
        <p className="mt-8 text-xs text-zinc-400 dark:text-zinc-600">
          YouTube &middot; TikTok &middot; Scroll or swipe through results
        </p>
      </main>
    </div>
  );
}
