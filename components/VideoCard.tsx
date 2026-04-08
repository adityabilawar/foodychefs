"use client";

import { useRef, useEffect, useCallback, useState } from "react";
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

const platformShort: Record<Platform, string> = {
  youtube: "YT",
  tiktok: "TT",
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
  const useDirect = source === "tiktok" && directVideoUrl;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [muteFeedbackKey, setMuteFeedbackKey] = useState(0);
  const [feedbackShowsMuted, setFeedbackShowsMuted] = useState(true);

  const tryPlay = useCallback((vid: HTMLVideoElement) => {
    vid.play().catch(() => {});
  }, []);

  useEffect(() => {
    if (!isActive) {
      setMuteFeedbackKey(0);
      return;
    }
    if (!useDirect) return;
    setMuted(true);
    const vid = videoRef.current;
    if (vid) {
      vid.muted = true;
      tryPlay(vid);
    }
  }, [isActive, useDirect, id, tryPlay]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !isActive || !useDirect) return;
    vid.muted = muted;
  }, [muted, isActive, useDirect]);

  const handleMuteTap = useCallback(() => {
    const next = !muted;
    setMuted(next);
    setFeedbackShowsMuted(next);
    setMuteFeedbackKey((k) => k + 1);
  }, [muted]);

  const handleMuteFeedbackEnd = useCallback(() => {
    setMuteFeedbackKey(0);
  }, []);

  return (
    <div className="relative h-[100dvh] w-full snap-start snap-always flex items-center justify-center bg-black overflow-hidden">
      {isActive ? (
        useDirect ? (
          <video
            ref={videoRef}
            src={directVideoUrl}
            className="absolute inset-0 h-full w-full object-cover md:object-contain"
            muted={muted}
            loop
            playsInline
            poster={thumbnail}
            onLoadedData={() => {
              const vid = videoRef.current;
              if (vid && vid.paused) tryPlay(vid);
            }}
          />
        ) : (
          <iframe
            src={embedUrl}
            className="absolute inset-0 w-full h-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            title={title}
          />
        )
      ) : (
        <img
          src={thumbnail}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover md:object-contain"
        />
      )}

      {isActive && useDirect && (
        <>
          <button
            type="button"
            onClick={handleMuteTap}
            aria-label={muted ? "Unmute video" : "Mute video"}
            aria-pressed={muted}
            className="absolute inset-y-0 left-0 z-[15] w-[calc(100%-5rem)] cursor-pointer border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          />
          {muteFeedbackKey > 0 && (
            <div
              key={muteFeedbackKey}
              className="mute-tap-feedback pointer-events-none absolute left-1/2 top-1/2 z-[25] flex h-20 w-20 items-center justify-center rounded-full bg-black/55 text-white"
              onAnimationEnd={handleMuteFeedbackEnd}
            >
              {feedbackShowsMuted ? (
                <SpeakerMutedIcon className="h-9 w-9" />
              ) : (
                <SpeakerOnIcon className="h-9 w-9" />
              )}
            </div>
          )}
        </>
      )}

      <span
        className="pointer-events-none absolute right-3 top-[max(3.5rem,env(safe-area-inset-top))] z-30 text-[10px] font-medium tracking-wide text-white/35"
        aria-hidden
      >
        {platformShort[source]}
      </span>

      {onToggleSave && (
        <div className="absolute right-2 bottom-[max(6rem,calc(env(safe-area-inset-bottom)+5rem))] z-30 flex flex-col items-center gap-1">
          <SaveButton isSaved={isSaved} onToggle={onToggleSave} />
          <span className="text-[11px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
            {isSaved ? "Saved" : "Save"}
          </span>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-0 left-0 right-14 z-20 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-20">
        <p className="text-[15px] font-bold leading-snug text-white drop-shadow-md">
          @
          {decodeHTMLEntities(channelTitle).replace(/^@+/, "")}
        </p>
        <p className="mt-1 line-clamp-3 text-sm leading-snug text-white/90 drop-shadow-md">
          {decodeHTMLEntities(title)}
        </p>
        {source === "tiktok" && videoUrl && (
          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto mt-2 inline-block text-xs font-medium text-white/55 underline decoration-white/30 underline-offset-2 transition-colors hover:text-white/85"
          >
            Open in TikTok
          </a>
        )}
      </div>
    </div>
  );
}

function SpeakerOnIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.54 8.46a5 5 0 010 7.07" />
      <path d="M19.07 4.93a10 10 0 010 14.14" />
    </svg>
  );
}

function SpeakerMutedIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <line x1="22" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="22" y2="15" />
    </svg>
  );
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
