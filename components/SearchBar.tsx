"use client";

import { useState, type FormEvent } from "react";
import type { Platform } from "@/lib/types";

interface SearchBarProps {
  onSearch: (ingredients: string, platforms: Platform[]) => void;
  loading: boolean;
}

const PLATFORM_OPTIONS: { id: Platform; label: string; icon: string }[] = [
  { id: "youtube", label: "YouTube", icon: "\u25B6" },
  { id: "tiktok", label: "TikTok", icon: "\u266A" },
];

export default function SearchBar({ onSearch, loading }: SearchBarProps) {
  const [input, setInput] = useState("");
  const [platforms, setPlatforms] = useState<Platform[]>([
    "youtube",
    "tiktok",
  ]);

  function togglePlatform(p: Platform) {
    setPlatforms((prev) => {
      if (prev.includes(p)) {
        if (prev.length === 1) return prev;
        return prev.filter((x) => x !== p);
      }
      return [...prev, p];
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (input.trim() && !loading) {
      onSearch(input.trim(), platforms);
    }
  }

  return (
    <div className="w-full max-w-xl flex flex-col gap-3">
      <form onSubmit={handleSubmit} className="flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. chicken, garlic, lemon"
          className="flex-1 rounded-full border border-zinc-300 bg-white px-5 py-3 text-base text-zinc-900 placeholder:text-zinc-400 shadow-sm outline-none transition-all focus:border-orange-400 focus:ring-2 focus:ring-orange-400/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-full bg-orange-500 px-6 py-3 text-base font-semibold text-white shadow-sm transition-all hover:bg-orange-600 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <svg
                className="h-5 w-5 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Searching
            </span>
          ) : (
            "Find Recipes"
          )}
        </button>
      </form>

      {/* Platform filter toggles */}
      <div className="flex justify-center gap-2">
        {PLATFORM_OPTIONS.map((opt) => {
          const active = platforms.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => togglePlatform(opt.id)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all active:scale-95 ${
                active
                  ? "border-orange-400 bg-orange-50 text-orange-600 dark:border-orange-500 dark:bg-orange-950/40 dark:text-orange-400"
                  : "border-zinc-200 bg-white text-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-500"
              }`}
            >
              <span className="mr-1">{opt.icon}</span>
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
