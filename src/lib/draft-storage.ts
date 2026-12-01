import { parseDrafts } from "@/lib/game-draft";
import type { Game } from "@/types";

const KEY = "cinemaquiz:drafts:v2";

// Storage can be blocked or full, so every access may throw.

export function loadDrafts(): Game[] {
  try {
    return parseDrafts(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export function saveDrafts(drafts: Game[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(drafts));
  } catch {
    // The editor warns up front when storage is unavailable.
  }
}

export function isStorageAvailable(): boolean {
  try {
    const testKey = `${KEY}:test`;
    localStorage.setItem(testKey, "1");
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}
