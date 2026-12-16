import { parseOmdbRating } from "@/lib/imdb-rating";
import { getMovieDetails } from "@/lib/tmdb";

const ONE_DAY = 24 * 60 * 60;

// Server-only: never expose the key with a NEXT_PUBLIC_ name.
const omdbKey = process.env.OMDB_API_KEY;

export interface ImdbInfo {
  imdbId: string;
  /** Null without an OMDb key, or if IMDb has no rating yet. */
  rating: number | null;
}

/** The movie's IMDb page and rating, or null if its IMDb ID is unknown. */
export async function getImdbInfo(tmdbId: number | null): Promise<ImdbInfo | null> {
  if (tmdbId === null) {
    return null;
  }
  const details = await getMovieDetails(tmdbId);
  if (!details?.imdbId) {
    return null;
  }
  return { imdbId: details.imdbId, rating: await getRating(details.imdbId) };
}

async function getRating(imdbId: string): Promise<number | null> {
  if (!omdbKey) {
    return null;
  }
  try {
    const params = new URLSearchParams({ i: imdbId, apikey: omdbKey });
    const response = await fetch(`https://www.omdbapi.com/?${params}`, {
      cache: "force-cache",
      next: { revalidate: ONE_DAY },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return parseOmdbRating(await response.json());
  } catch (error) {
    // The URL holds the key, so only the reason is logged.
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`OMDb lookup failed for ${imdbId}: ${reason}`);
    return null;
  }
}
