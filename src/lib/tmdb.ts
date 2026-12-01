import type { MovieSearchResult } from "@/types";

const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p";
const ONE_HOUR = 60 * 60;
const ONE_DAY = 24 * ONE_HOUR;
const TIMEOUT_MS = 5000;

// Server-only: the token must never be exposed with a NEXT_PUBLIC_ name.
const token = process.env.TMDB_ACCESS_TOKEN;

export function isTmdbConfigured(): boolean {
  return Boolean(token);
}

/** The movie's poster URL, or null if TMDB has none or cannot be reached. */
export async function getPosterUrl(tmdbId: number): Promise<string | null> {
  if (!isTmdbConfigured()) {
    return null;
  }

  try {
    const body = await tmdbFetch(`/movie/${tmdbId}`, ONE_DAY);
    return toImageUrl(readPosterPath(body), "w500");
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`TMDB lookup failed for movie ${tmdbId}: ${reason}`);
    return null;
  }
}

/** Movies matching the query. Throws if TMDB cannot be reached. */
export async function searchMovies(
  query: string,
): Promise<MovieSearchResult[]> {
  const params = new URLSearchParams({
    query,
    include_adult: "false",
    language: "en-US",
  });
  const body = await tmdbFetch(`/search/movie?${params}`, ONE_HOUR);

  if (!isRecord(body) || !Array.isArray(body.results)) {
    throw new Error("Unexpected response");
  }
  return body.results.map(readSearchResult).filter((movie) => movie !== null);
}

async function tmdbFetch(path: string, revalidate: number): Promise<unknown> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "force-cache",
    next: { revalidate },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

/** Null if the entry is unusable, for example without a release date. */
function readSearchResult(entry: unknown): MovieSearchResult | null {
  if (
    !isRecord(entry) ||
    !Number.isInteger(entry.id) ||
    typeof entry.title !== "string" ||
    typeof entry.release_date !== "string"
  ) {
    return null;
  }

  const releaseYear = Number(entry.release_date.slice(0, 4));
  if (!releaseYear) {
    return null;
  }

  return {
    tmdbId: entry.id as number,
    title: entry.title,
    releaseYear,
    posterUrl: toImageUrl(readPosterPath(entry), "w185"),
  };
}

function readPosterPath(body: unknown): string | null {
  if (isRecord(body)) {
    const { poster_path: path } = body;
    if (path === null || (typeof path === "string" && path.startsWith("/"))) {
      return path;
    }
  }
  throw new Error("Unexpected response");
}

function toImageUrl(path: string | null, size: string): string | null {
  return path && `${IMAGE_URL}/${size}${path}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
