"use client";

import { useState, useEffect, useCallback } from "react";
import type { VideoResult, Platform, SavedRecipe } from "@/lib/types";

const STORAGE_KEY = "foodychefs-saved-recipes";
const SYNC_EVENT = "foodychefs-saved-sync";

function readFromStorage(): SavedRecipe[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeAndBroadcast(recipes: SavedRecipe[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
  } catch {
    // localStorage full or unavailable
  }
  // Notify other hook instances in the same page
  window.dispatchEvent(new Event(SYNC_EVENT));
}

export function useSavedRecipes() {
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);

  useEffect(() => {
    setSavedRecipes(readFromStorage());

    // Re-read when another hook instance writes, or when this tab regains focus
    const sync = () => setSavedRecipes(readFromStorage());
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  const isSaved = useCallback(
    (videoId: string, source: Platform) =>
      savedRecipes.some((r) => r.id === videoId && r.source === source),
    [savedRecipes]
  );

  const toggleSave = useCallback(
    (video: VideoResult) => {
      setSavedRecipes((prev) => {
        const exists = prev.some(
          (r) => r.id === video.id && r.source === video.source
        );
        const next = exists
          ? prev.filter(
              (r) => !(r.id === video.id && r.source === video.source)
            )
          : [{ ...video, savedAt: Date.now() }, ...prev];
        writeAndBroadcast(next);
        return next;
      });
    },
    []
  );

  const removeSaved = useCallback(
    (videoId: string, source: Platform) => {
      setSavedRecipes((prev) => {
        const next = prev.filter(
          (r) => !(r.id === videoId && r.source === source)
        );
        writeAndBroadcast(next);
        return next;
      });
    },
    []
  );

  return {
    savedRecipes,
    isSaved,
    toggleSave,
    removeSaved,
    count: savedRecipes.length,
  };
}
