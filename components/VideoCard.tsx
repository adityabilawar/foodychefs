"use client";

import { useRef, useEffect, useCallback } from "react";
import SaveButton from "./SaveButton";
import type { Platform } from "@/lib/types";

interface VideoCardProps {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  source: Platform;
  videoUrl?: string;
  directVideoUrl?: string;
  isActive: boolean;
  isSaved?: boolean;
  onToggleSave?: () => void;
}

function getEmbedUrl(source: Platform, id: string): string {
  switch (source) {
    case "tiktok":
      return `https://www.tiktok.com/player/v1/${id}?autoplay=1&loop=1&controls=1&music_info=0&description=0`;
    default:
      return `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&loop=1&playlist=${id}&controls=1&modestbranding=1&rel=0&playsinline=1`;
  }
}

const platformMeta: Record<Platform, { label: string; color: string }> = {
  youtube: { label: "YouTube", color: "bg-red-600" },
  tiktok: { label: "TikTok", color: "bg-black" },
};

export default function VideoCard({
  id,
  title,
  channelTitle,
  thumbnail,
  source,
  videoUrl,
  directVideoUrl,
  isActive,
  isSaved = false,
  onToggleSave,
}: VideoCardProps) {
  const embedUrl = getEmbedUrl(source, id);
  const meta = platformMeta[source];
  const useDirect = source === "tiktok" && directVideoUrl;
  const videoRef = useRef<HTMLVideoElement>(null);

  const tryPlay = useCallback((vid: HTMLVideoElement) => {
    vid.play().catch(() => {});
  }, []);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !isActive || !useDirect) return;
    vid.muted = true;
    tryPlay(vid);
  }, [isActive, useDirect, tryPlay]);

  return (
    <div className="relative h-[100dvh] w-full snap-start snap-always flex items-center justify-center bg-black">
      {isActive ? (
        useDirect ? (
          <video
            ref={videoRef}
            src={directVideoUrl}
            className="absolute inset-0 w-full h-full object-contain"
            muted
            loop
            playsInline
            controls
            poster={thumbnail}
            onLoadedData={() => {
              const vid = videoRef.current;
              if (vid && vid.paused) tryPlay(vid);
            }}
          />
        ) : (
          <iframe
            src={embedUrl}
            className="absolute inset-0 w-full h-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            title={title}
          />
        )
      ) : (
        <img
          src={thumbnail}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {/* Source badge */}
      <div className="absolute top-4 right-4 z-30">
        <span
          className={`inline-flex items-center gap-1 rounded-full ${meta.color} px-3 py-1 text-xs font-semibold text-white shadow-lg`}
        >
          <PlatformIcon source={source} />
          {meta.label}
        </span>
      </div>

      {/* Save button — right side action bar */}
      {onToggleSave && (
        <div className="absolute right-3 bottom-32 z-30 flex flex-col items-center gap-1">
          <SaveButton isSaved={isSaved} onToggle={onToggleSave} />
          <span className="text-[10px] font-medium text-white drop-shadow-lg">
            {isSaved ? "Saved" : "Save"}
          </span>
        </div>
      )}

      {/* Bottom gradient + info */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-5 pb-8 pt-16 pointer-events-none">
        <p className="text-white text-base font-semibold leading-tight line-clamp-2 drop-shadow-lg">
          {decodeHTMLEntities(title)}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-white/70 text-sm drop-shadow-lg">
            {channelTitle}
          </p>
          {source === "tiktok" && videoUrl && (
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto text-xs text-white/50 underline hover:text-white/80 transition-colors"
            >
              Open in app
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function PlatformIcon({ source }: { source: Platform }) {
  switch (source) {
    case "youtube":
      return (
        <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.546 12 3.546 12 3.546s-7.505 0-9.377.504A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.504 9.376.504 9.376.504s7.505 0 9.377-.504a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.69a8.16 8.16 0 0 0 4.77 1.52V6.79a4.85 4.85 0 0 1-1.01-.1z" />
        </svg>
      );
  }
}

function decodeHTMLEntities(text: string): string {
  const map: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&#x27;": "'",
    "&#x2F;": "/",
  };
  return text.replace(
    /&(?:#x?[0-9a-f]+|[a-z]+);/gi,
    (match) => map[match] ?? match
  );
}
