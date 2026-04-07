"use client";

import { useState } from "react";
import SearchBar from "@/components/SearchBar";
import VideoFeed from "@/components/VideoFeed";
import type { VideoResult } from "@/app/api/search/route";

export default function Home() {
  const [videos, setVideos] = useState<VideoResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showFeed, setShowFeed] = useState(false);

  async function handleSearch(ingredients: string) {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Search failed");
        return;
      }

      if (!data.videos?.length) {
        setError("No videos found. Try different ingredients!");
        return;
      }

      setVideos(data.videos);
      setQuery(ingredients);
      setShowFeed(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleBack() {
    setShowFeed(false);
  }

  if (showFeed && videos.length > 0) {
    return <VideoFeed videos={videos} onBack={handleBack} query={query} />;
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 px-4 font-sans dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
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
          {["chicken, garlic", "pasta, tomato", "salmon, lemon", "tofu, ginger"].map(
            (hint) => (
              <button
                key={hint}
                onClick={() => handleSearch(hint)}
                disabled={loading}
                className="rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-sm text-zinc-600 transition-all hover:border-orange-300 hover:text-orange-600 active:scale-95 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-orange-500 dark:hover:text-orange-400"
              >
                {hint}
              </button>
            )
          )}
        </div>

        {/* Footer hint */}
        <p className="mt-8 text-xs text-zinc-400 dark:text-zinc-600">
          Powered by YouTube Shorts &middot; Scroll or swipe through results
        </p>
      </main>
    </div>
  );
}
