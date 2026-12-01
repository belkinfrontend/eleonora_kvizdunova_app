const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";
const ONE_DAY = 60 * 60 * 24;
const TIMEOUT_MS = 5000;

// Server-only: the token must never be exposed with a NEXT_PUBLIC_ name.
const token = process.env.TMDB_ACCESS_TOKEN;

/** The movie's poster URL, or null if TMDB has none or cannot be reached. */
export async function getPosterUrl(tmdbId: number): Promise<string | null> {
  if (!token) {
    return null;
  }

  try {
    const response = await fetch(`${API_URL}/movie/${tmdbId}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "force-cache",
      next: { revalidate: ONE_DAY },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const posterPath = readPosterPath(await response.json());
    return posterPath && `${IMAGE_URL}${posterPath}`;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`TMDB lookup failed for movie ${tmdbId}: ${reason}`);
    return null;
  }
}

function readPosterPath(body: unknown): string | null {
  if (typeof body === "object" && body !== null && "poster_path" in body) {
    const { poster_path: path } = body;
    if (path === null || (typeof path === "string" && path.startsWith("/"))) {
      return path;
    }
  }
  throw new Error("Unexpected response");
}
