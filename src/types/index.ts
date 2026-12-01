export interface Movie {
  id: string;
  /** ID on themoviedb.org, or null if the movie is not matched. */
  tmdbId: number | null;
  title: string;
  releaseYear: number;
  /** Path to an image in /public that overrides the TMDB poster, or null. */
  poster: string | null;
}

export interface Game {
  id: string;
  title: string;
  /** Calendar date in ISO format: YYYY-MM-DD. */
  date: string;
  movies: Movie[];
  /** Increases with every save; 0 until the game is first saved. */
  version: number;
}

export interface MovieSearchResult {
  tmdbId: number;
  title: string;
  releaseYear: number;
  posterUrl: string | null;
}
