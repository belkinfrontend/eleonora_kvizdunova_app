import type { Game, Movie } from "@/types";

export const MOVIE_STATUSES = [
  { value: "watched", label: "Watched" },
  { value: "want", label: "Want to Watch" },
  { value: "notInterested", label: "Not Interested" },
] as const;

export type MovieStatus = (typeof MOVIE_STATUSES)[number]["value"];

/** A user's statuses, keyed by movie key. */
export type StatusMap = Record<string, MovieStatus>;

export function isMovieStatus(value: unknown): value is MovieStatus {
  return MOVIE_STATUSES.some((status) => status.value === value);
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
  counts: Record<MovieStatus, number>;
  games: GameProgress[];
}

/** Statuses of movies that are no longer in any game are left out. */
export function computeStats(games: Game[], statuses: StatusMap): UserStats {
  const keys = new Set(
    games.flatMap((game) => game.movies.map(getMovieKey)),
  );
  const counts: Record<MovieStatus, number> = {
    watched: 0,
    want: 0,
    notInterested: 0,
  };
  for (const key of keys) {
    const status = statuses[key];
    if (status) {
      counts[status] += 1;
    }
  }

  return {
    total: keys.size,
    counts,
    games: games.map((game) => ({
      id: game.id,
      title: game.title,
      total: game.movies.length,
      watched: game.movies.filter(
        (movie) => statuses[getMovieKey(movie)] === "watched",
      ).length,
    })),
  };
}

export function toPercent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}
