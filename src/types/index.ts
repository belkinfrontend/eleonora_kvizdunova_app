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

/** Titles shown to visitors: Russian, plus the original if it differs. */
export interface MovieTitles {
  title: string;
  /** Null when it is the same as the title. */
  originalTitle: string | null;
  /** Language code of the original title, for example "en", or null. */
  originalLanguage: string | null;
}

export interface MovieSearchResult extends MovieTitles {
  tmdbId: number;
  releaseYear: number;
  posterUrl: string | null;
}
