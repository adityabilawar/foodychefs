"use client";

import { useState } from "react";
import Link from "next/link";
import VideoFeed from "@/components/VideoFeed";
import { useSavedRecipes } from "@/lib/useSavedRecipes";
import type { Platform } from "@/lib/types";

const platformMeta: Record<Platform, { label: string; color: string }> = {
  youtube: { label: "YouTube", color: "bg-red-600" },
  tiktok: { label: "TikTok", color: "bg-black" },
};

export default function SavedPage() {
  const { savedRecipes, removeSaved, count } = useSavedRecipes();
  const [feedIndex, setFeedIndex] = useState<number | null>(null);

  if (feedIndex !== null && savedRecipes.length > 0) {
    return (
      <VideoFeed
        videos={savedRecipes}
        onBack={() => setFeedIndex(null)}
        query="Saved Recipes"
        initialIndex={Math.min(feedIndex, savedRecipes.length - 1)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b border-zinc-200 dark:bg-zinc-900/80 dark:border-zinc-800">
        <div className="mx-auto max-w-4xl flex items-center justify-between px-4 py-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-600 transition-all hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Home
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-zinc-900 dark:text-white">
              Saved Recipes
            </h1>
            {count > 0 && (
              <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-xs font-medium text-white">
                {count}
              </span>
            )}
          </div>
          <div className="w-20" />
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-4xl px-4 py-6">
        {count === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
              <svg
                className="h-8 w-8 text-zinc-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.75 8.25c0-3.15-2.58-5.25-5.437-5.25A5.5 5.5 0 0012 5.052 5.5 5.5 0 007.688 3C4.86 3 2.25 5.1 2.25 8.25c0 7.22 9.75 12.75 9.75 12.75S21.75 15.47 21.75 8.25z"
                />
              </svg>
            </div>
            <p className="text-zinc-500 dark:text-zinc-400">
              No saved recipes yet. Start browsing and save your favorites!
            </p>
            <Link
              href="/"
              className="rounded-full bg-orange-500 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-orange-600 active:scale-95"
            >
              Browse Recipes
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {savedRecipes.map((recipe, i) => {
              const meta = platformMeta[recipe.source];
              return (
                <div
                  key={`${recipe.source}-${recipe.id}`}
                  className="group relative cursor-pointer overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800"
                  onClick={() => setFeedIndex(i)}
                >
                  {/* Thumbnail */}
                  <div className="aspect-video relative">
                    <img
                      src={recipe.thumbnail}
                      alt={recipe.title}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    {/* Platform badge */}
                    <span
                      className={`absolute top-2 left-2 inline-flex items-center gap-1 rounded-full ${meta.color} px-2 py-0.5 text-[10px] font-semibold text-white`}
                    >
                      {meta.label}
                    </span>
                    {/* Remove button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSaved(recipe.id, recipe.source);
                      }}
                      className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500"
                      aria-label="Remove saved recipe"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                    {/* Gradient overlay */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-2 pt-6">
                      <p className="text-xs font-medium text-white line-clamp-2 leading-tight">
                        {recipe.title}
                      </p>
                    </div>
                  </div>
                  {/* Channel */}
                  <div className="px-2 py-1.5">
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {recipe.channelTitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
