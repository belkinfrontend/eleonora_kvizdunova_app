import type { Game, Movie } from "@/types";

/** A movie is either watched or not; only "watched" is stored. */
export type MovieStatus = "watched";

/** A user's statuses, keyed by movie key. */
export type StatusMap = Record<string, MovieStatus>;

export function isMovieStatus(value: unknown): value is MovieStatus {
  return value === "watched";
}

/** The same movie has the same key in every game. */
export function getMovieKey(movie: Pick<Movie, "id" | "tmdbId">): string {
  return movie.tmdbId === null ? `local-${movie.id}` : `tmdb-${movie.tmdbId}`;
}

export interface GameProgress {
  id: string;
  title: string;
  total: number;
  watched: number;
}

export interface UserStats {
  /** Movies in any game, each counted once. */
  total: number;
  watched: number;
  games: GameProgress[];
}

/** Statuses of movies that are no longer in any game are left out. */
export function computeStats(games: Game[], statuses: StatusMap): UserStats {
  const keys = new Set(games.flatMap((game) => game.movies.map(getMovieKey)));
  const isWatched = (key: string) => statuses[key] === "watched";

  return {
    total: keys.size,
    watched: [...keys].filter(isWatched).length,
    games: games.map((game) => ({
      id: game.id,
      title: game.title,
      total: game.movies.length,
      watched: game.movies.filter((movie) => isWatched(getMovieKey(movie)))
        .length,
    })),
  };
}

export function toPercent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

/** For each movie key, in how many games the movie was asked. */
export function countAskedByMovie(
  games: { movies: { id: string; tmdbId: number | null }[] }[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const game of games) {
    // A movie listed twice in one game was still asked in one game.
    for (const key of new Set(game.movies.map(getMovieKey))) {
      counts[key] = (counts[key] ?? 0) + 1;
    }
  }
  return counts;
}
