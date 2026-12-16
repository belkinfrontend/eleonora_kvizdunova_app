// Pure helpers for IMDb ratings from the OMDb API.

/** "7.8" becomes 7.8; "N/A", missing or odd values become null. */
export function parseOmdbRating(body: unknown): number | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { Response: ok, imdbRating } = body as Record<string, unknown>;
  if (ok !== "True" || typeof imdbRating !== "string") {
    return null;
  }
  if (!/^(10(\.0)?|\d(\.\d)?)$/.test(imdbRating)) {
    return null;
  }
  return Number(imdbRating);
}

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

export function imdbTitleUrl(imdbId: string): string {
  return `https://www.imdb.com/title/${imdbId}/`;
}
