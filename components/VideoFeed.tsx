"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import VideoCard from "./VideoCard";
import { useSavedRecipes } from "@/lib/useSavedRecipes";
import type { VideoResult } from "@/lib/types";

interface VideoFeedProps {
  videos: VideoResult[];
  onBack: () => void;
  query: string;
  initialIndex?: number;
}

const SOURCE_LABELS: Record<string, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Reels",
};

export default function VideoFeed({ videos, onBack, query, initialIndex = 0 }: VideoFeedProps) {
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

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Back button */}
      <button
        onClick={onBack}
        className="fixed top-4 left-4 z-[60] flex items-center gap-2 rounded-full bg-black/50 backdrop-blur-sm px-4 py-2 text-sm font-medium text-white transition-all hover:bg-black/70"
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
        Back
      </button>

      {/* Query badge + source + counter */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2">
        <div className="rounded-full bg-black/50 backdrop-blur-sm px-4 py-2 text-sm text-white/80">
          {query}
        </div>
        <div className="rounded-full bg-black/50 backdrop-blur-sm px-3 py-2 text-xs text-white/60 tabular-nums">
          {activeIndex + 1} / {videos.length}
        </div>
        {sourceLabel && (
          <div className="rounded-full bg-black/50 backdrop-blur-sm px-3 py-2 text-xs text-white/60">
            {sourceLabel}
          </div>
        )}
      </div>

      {/* Scrollable feed */}
      <div
        ref={containerRef}
        className="h-[100dvh] w-full overflow-y-scroll snap-y snap-mandatory scroll-smooth"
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
    </div>
  );
}
