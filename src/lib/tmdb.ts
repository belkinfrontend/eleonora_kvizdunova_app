import type { MovieSearchResult, MovieTitles } from "@/types";

const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p";
const ONE_HOUR = 60 * 60;
const ONE_DAY = 24 * ONE_HOUR;
const TIMEOUT_MS = 5000;
// Russian titles; TMDB also picks a Russian poster when it has one.
const LANGUAGE = "ru-RU";

// Server-only: the token must never be exposed with a NEXT_PUBLIC_ name.
const token = process.env.TMDB_ACCESS_TOKEN;

export function isTmdbConfigured(): boolean {
  return Boolean(token);
}

export interface MovieDetails extends MovieTitles {
  posterUrl: string | null;
  /** For example "tt0078748", or null if TMDB does not know it. */
  imdbId: string | null;
}

/** Russian titles and poster, or null if TMDB cannot be reached. */
export async function getMovieDetails(
  tmdbId: number,
): Promise<MovieDetails | null> {
  if (!isTmdbConfigured()) {
    return null;
  }

  try {
    const params = new URLSearchParams({ language: LANGUAGE });
    const body = await tmdbFetch(`/movie/${tmdbId}?${params}`, ONE_DAY);
    const titles = readTitles(body);
    if (!titles) {
      throw new Error("Unexpected response");
    }
    return {
      ...titles,
      posterUrl: toImageUrl(readPosterPath(body), "w500"),
      imdbId: readImdbId(body),
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`TMDB lookup failed for movie ${tmdbId}: ${reason}`);
    return null;
  }
}

/** Titles of the given movies, keyed by TMDB ID; missing ones are left out. */
export async function getTitlesById(
  tmdbIds: Iterable<number>,
): Promise<Record<number, MovieTitles>> {
  const unique = [...new Set(tmdbIds)];
  const details = await Promise.all(unique.map(getMovieDetails));
  const titles: Record<number, MovieTitles> = {};
  details.forEach((movie, index) => {
    if (movie) {
      const { title, originalTitle, originalLanguage } = movie;
      titles[unique[index]] = { title, originalTitle, originalLanguage };
    }
  });
  return titles;
}

/** Movies matching the query. Throws if TMDB cannot be reached. */
export async function searchMovies(
  query: string,
): Promise<MovieSearchResult[]> {
  const params = new URLSearchParams({
    query,
    include_adult: "false",
    language: LANGUAGE,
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
  const titles = readTitles(entry);
  if (
    !titles ||
    !isRecord(entry) ||
    !Number.isInteger(entry.id) ||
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
    ...titles,
    releaseYear,
    posterUrl: toImageUrl(readPosterPath(entry), "w185"),
  };
}

function readTitles(body: unknown): MovieTitles | null {
  if (!isRecord(body) || typeof body.title !== "string" || !body.title.trim()) {
    return null;
  }
  const title = body.title.trim();
  const original =
    typeof body.original_title === "string" ? body.original_title.trim() : "";
  const language = body.original_language;
  return {
    title,
    originalTitle: original && original !== title ? original : null,
    // Only a plain code is safe to use as an HTML lang attribute.
    originalLanguage:
      typeof language === "string" && /^[a-z]{2,3}$/.test(language)
        ? language
        : null,
  };
}

function readImdbId(body: unknown): string | null {
  const id = isRecord(body) ? body.imdb_id : null;
  return typeof id === "string" && /^tt\d{5,10}$/.test(id) ? id : null;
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
