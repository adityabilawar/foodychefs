"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import VideoCard from "./VideoCard";
import { useSavedRecipes } from "@/lib/useSavedRecipes";
import type { MatchMode, VideoResult } from "@/lib/types";

interface VideoFeedProps {
  videos: VideoResult[];
  onBack: () => void;
  query: string;
  initialIndex?: number;
  /** When results used k-of-n or broader queries, UI can explain match quality. */
  matchMode?: MatchMode;
}

const SOURCE_LABELS: Record<string, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Reels",
};

export default function VideoFeed({
  videos,
  onBack,
  query,
  initialIndex = 0,
  matchMode,
}: VideoFeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const { isSaved, toggleSave } = useSavedRecipes();

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    setActiveIndex(idx);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    if (initialIndex > 0) {
      const el = containerRef.current;
      if (!el) return;
      requestAnimationFrame(() => {
        el.scrollTo({ top: initialIndex * el.clientHeight });
      });
    }
  }, [initialIndex]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const el = containerRef.current;
      if (!el) return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        const next = Math.min(activeIndex + 1, videos.length - 1);
        el.scrollTo({ top: next * el.clientHeight, behavior: "smooth" });
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        const prev = Math.max(activeIndex - 1, 0);
        el.scrollTo({ top: prev * el.clientHeight, behavior: "smooth" });
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, videos.length]);

  const activeVideo = videos[activeIndex];
  const sourceLabel = activeVideo
    ? SOURCE_LABELS[activeVideo.source] ?? activeVideo.source
    : "";

  const progressPct =
    videos.length > 0
      ? ((activeIndex + 1) / videos.length) * 100
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="fixed z-[60] flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors hover:bg-black/55 active:scale-95"
        style={{
          top: "max(0.75rem, env(safe-area-inset-top))",
          left: "max(0.75rem, env(safe-area-inset-left))",
        }}
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>

      <div
        className="fixed left-1/2 z-[60] max-w-[min(calc(100vw-5.5rem),20rem)] -translate-x-1/2"
        style={{
          top: "max(0.75rem, env(safe-area-inset-top))",
        }}
      >
        <div
          className="truncate rounded-full bg-black/40 px-3 py-1.5 text-center text-xs text-white/85 backdrop-blur-md tabular-nums"
          title={`${query}${sourceLabel ? ` · ${sourceLabel}` : ""} · ${activeIndex + 1} / ${videos.length}`}
        >
          <span className="font-medium">{query}</span>
          <span className="text-white/50"> · </span>
          <span className="text-white/65">
            {activeIndex + 1}/{videos.length}
          </span>
          {sourceLabel ? (
            <>
              <span className="text-white/50"> · </span>
              <span className="text-white/55">{sourceLabel}</span>
            </>
          ) : null}
        </div>
      </div>

      {matchMode === "relaxed" && (
        <div
          className="fixed left-1/2 z-[60] max-w-sm -translate-x-1/2 px-3"
          style={{
            top: "calc(max(0.75rem, env(safe-area-inset-top)) + 2.75rem)",
          }}
        >
          <p className="rounded-md bg-amber-500/15 px-2.5 py-1.5 text-center text-[11px] leading-snug text-amber-100/95 ring-1 ring-amber-400/25">
            Close matches: not every ingredient appears in each video. Results
            may still fit your search.
          </p>
        </div>
      )}

      <div
        ref={containerRef}
        className="feed-vertical-scroll h-[100dvh] w-full snap-y snap-mandatory overflow-y-scroll scroll-smooth"
      >
        {videos.map((video, i) => (
          <VideoCard
            key={`${video.source}-${video.id}`}
            {...video}
            isActive={i === activeIndex}
            isSaved={isSaved(video.id, video.source)}
            onToggleSave={() => toggleSave(video)}
          />
        ))}
      </div>

      <div
        className="pointer-events-none fixed right-0 left-0 z-[60] h-0.5 bg-white/15"
        style={{
          bottom: "max(0px, env(safe-area-inset-bottom))",
        }}
      >
        <div
          className="h-full bg-white/70 transition-[width] duration-150 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
}
