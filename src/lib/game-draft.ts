import type { Game, Movie, MovieSearchResult } from "@/types";

export const MAX_TITLE_LENGTH = 80;
export const MAX_MOVIES = 200;
const MAX_TEXT_LENGTH = 300;

export interface EditorState {
  published: Game[];
  /** Edited games. Each version is the one that editing started from. */
  drafts: Game[];
  selectedGameId: string;
}

export type EditorAction =
  | { type: "selectGame"; gameId: string }
  | { type: "createGame"; title: string; date: string }
  | { type: "addMovie"; result: MovieSearchResult }
  | { type: "removeMovie"; movieId: string }
  | { type: "discardChanges" }
  /** `submitted` is the draft as it was sent to the server. */
  | { type: "gameSaved"; submitted: Game; saved: Game }
  | { type: "publishedChanged"; game: Game };

// Reducer

export function createEditorState(
  published: Game[],
  drafts: Game[],
): EditorState {
  return selectFirstGame({
    published,
    drafts: drafts.filter((draft) => differsFromPublished(draft, published)),
    selectedGameId: "",
  });
}

export function editorReducer(
  state: EditorState,
  action: EditorAction,
): EditorState {
  switch (action.type) {
    case "selectGame":
      return { ...state, selectedGameId: action.gameId };

    case "createGame": {
      const title = normalizeSpaces(action.title);
      if (validateNewGame(title, action.date) !== null) {
        return state;
      }
      const takenIds = getAllGames(state).map((game) => game.id);
      const id = createGameId(title, action.date, takenIds);
      const game: Game = {
        id,
        title,
        date: action.date,
        movies: [],
        version: 0,
      };
      return {
        ...state,
        drafts: [...state.drafts, game],
        selectedGameId: id,
      };
    }

    case "addMovie": {
      const game = getSelectedGame(state);
      if (!game || findMovie(game, action.result)) {
        return state;
      }
      return saveMovies(state, game, [...game.movies, toMovie(action.result)]);
    }

    case "removeMovie": {
      const game = getSelectedGame(state);
      if (!game) {
        return state;
      }
      return saveMovies(
        state,
        game,
        game.movies.filter((movie) => movie.id !== action.movieId),
      );
    }

    case "discardChanges": {
      const next: EditorState = {
        ...state,
        drafts: state.drafts.filter(
          (draft) => draft.id !== state.selectedGameId,
        ),
      };
      return getSelectedGame(next) ? next : selectFirstGame(next);
    }

    case "gameSaved": {
      const { submitted, saved } = action;
      const current = getDraft(state, submitted.id);
      const others = state.drafts.filter((draft) => draft !== current);
      // Edits made while saving stay as a draft on top of the saved game.
      const rest =
        current && !isSameGame(current, submitted)
          ? [{ ...current, id: saved.id, version: saved.version }]
          : [];
      return {
        published: replacePublished(state, saved),
        drafts: [...others, ...rest],
        selectedGameId:
          state.selectedGameId === submitted.id
            ? saved.id
            : state.selectedGameId,
      };
    }

    case "publishedChanged":
      return { ...state, published: replacePublished(state, action.game) };
  }
}

function selectFirstGame(state: EditorState): EditorState {
  return { ...state, selectedGameId: getAllGames(state)[0]?.id ?? "" };
}

function replacePublished(state: EditorState, game: Game): Game[] {
  return [...state.published.filter((other) => other.id !== game.id), game];
}

function saveMovies(
  state: EditorState,
  game: Game,
  movies: Movie[],
): EditorState {
  const draft: Game = { ...game, movies };
  const others = state.drafts.filter((other) => other.id !== game.id);

  return {
    ...state,
    drafts: differsFromPublished(draft, state.published)
      ? [...others, draft]
      : others,
  };
}

// Derived data

/** Published games with drafts applied, newest first. */
export function getAllGames(state: EditorState): Game[] {
  const untouched = state.published.filter((game) => !getDraft(state, game.id));
  return [...state.drafts, ...untouched].sort(
    (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
  );
}

export function getSelectedGame(state: EditorState): Game | undefined {
  return getAllGames(state).find((game) => game.id === state.selectedGameId);
}

export function hasChanges(state: EditorState, gameId: string): boolean {
  return getDraft(state, gameId) !== undefined;
}

export function isNewGame(game: Game): boolean {
  return game.version === 0;
}

/** True if the published game changed after the draft was started. */
export function hasConflict(state: EditorState, gameId: string): boolean {
  const draft = getDraft(state, gameId);
  const published = getPublished(state, gameId);
  return (
    draft !== undefined &&
    published !== undefined &&
    !isNewGame(draft) &&
    draft.version !== published.version
  );
}

function getDraft(state: EditorState, gameId: string): Game | undefined {
  return state.drafts.find((draft) => draft.id === gameId);
}

function getPublished(state: EditorState, gameId: string): Game | undefined {
  return state.published.find((game) => game.id === gameId);
}

function differsFromPublished(draft: Game, published: Game[]): boolean {
  const current = published.find((game) => game.id === draft.id);
  return !current || !isSameGame(draft, current);
}

/** Compares content; the version does not matter. */
export function isSameGame(a: Game, b: Game): boolean {
  return serializeGame(a) === serializeGame(b);
}

// Movies

/** The game's own entry for this movie, if it is already there. */
export function findMovie(
  game: Pick<Game, "movies">,
  candidate: Pick<Movie, "tmdbId" | "title" | "releaseYear">,
): Movie | undefined {
  return game.movies.find((movie) =>
    movie.tmdbId !== null && candidate.tmdbId !== null
      ? movie.tmdbId === candidate.tmdbId
      : movie.releaseYear === candidate.releaseYear &&
        toComparable(movie.title) === toComparable(candidate.title),
  );
}

function toMovie({ tmdbId, title, releaseYear }: MovieSearchResult): Movie {
  return { id: `tmdb-${tmdbId}`, tmdbId, title, releaseYear, poster: null };
}

function toComparable(title: string): string {
  return normalizeSpaces(title).toLowerCase();
}

function normalizeSpaces(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

// New games

export interface NewGameError {
  field: "title" | "date";
  message: string;
}

export function validateNewGame(
  title: string,
  date: string,
): NewGameError | null {
  const { length } = normalizeSpaces(title);
  if (length === 0) {
    return { field: "title", message: "Enter a title." };
  }
  if (length > MAX_TITLE_LENGTH) {
    return {
      field: "title",
      message: `Use ${MAX_TITLE_LENGTH} characters or fewer.`,
    };
  }
  if (!isIsoDate(date)) {
    return { field: "date", message: "Enter a valid date." };
  }
  return null;
}

export function createGameId(
  title: string,
  date: string,
  takenIds: string[],
): string {
  const latin = title.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const slug = latin.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  // Other alphabets would be lost: "Квиз 5" must not become just "5".
  const losesLetters = /\p{L}/u.test(latin.replace(/[a-z]/g, ""));
  const base = slug && !losesLetters ? slug : `quiz-${date}`;

  let id = base;
  for (let suffix = 2; takenIds.includes(id); suffix++) {
    id = `${base}-${suffix}`;
  }
  return id;
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value);
  // The round trip rejects dates such as 2026-02-31.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// JSON

/** The contents of a JSON file. The version belongs to the database only. */
export function serializeGame(game: Game): string {
  const clean: Omit<Game, "version"> = {
    id: game.id,
    title: game.title,
    date: game.date,
    movies: game.movies.map(({ id, tmdbId, title, releaseYear, poster }) => ({
      id,
      tmdbId,
      title,
      releaseYear,
      poster,
    })),
  };
  return `${JSON.stringify(clean, null, 2)}\n`;
}

/** Drafts from stored JSON; anything malformed is dropped. */
export function parseDrafts(json: string | null): Game[] {
  if (!json) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? value.filter(isGame) : [];
  } catch {
    return [];
  }
}

export function isGame(value: unknown): value is Game {
  return (
    isRecord(value) &&
    isGameId(value.id) &&
    typeof value.title === "string" &&
    typeof value.date === "string" &&
    isIsoDate(value.date) &&
    Array.isArray(value.movies) &&
    value.movies.every(isMovie) &&
    Number.isInteger(value.version) &&
    Number(value.version) >= 0
  );
}

export function isGameId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9-]{1,120}$/.test(value);
}

/** The rules a game must follow to be stored. Used on the server. */
export function isStorable(value: unknown): value is Game {
  return (
    isGame(value) &&
    value.title === normalizeSpaces(value.title) &&
    validateNewGame(value.title, value.date) === null &&
    value.movies.length <= MAX_MOVIES &&
    value.movies.every(
      (movie, index) =>
        movie.id.length <= MAX_TEXT_LENGTH &&
        movie.title.trim() !== "" &&
        movie.title.length <= MAX_TEXT_LENGTH &&
        movie.releaseYear > 1800 &&
        movie.releaseYear < 3000 &&
        (movie.poster === null || isLocalPath(movie.poster)) &&
        !hasDuplicate(value.movies.slice(0, index), movie),
    )
  );
}

function hasDuplicate(movies: Movie[], movie: Movie): boolean {
  return (
    movies.some((other) => other.id === movie.id) ||
    findMovie({ movies }, movie) !== undefined
  );
}

function isLocalPath(path: string): boolean {
  return /^\/[\w-][\w./-]{0,200}$/.test(path);
}

function isMovie(value: unknown): value is Movie {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.tmdbId === null || Number.isInteger(value.tmdbId)) &&
    typeof value.title === "string" &&
    Number.isInteger(value.releaseYear) &&
    (value.poster === null || typeof value.poster === "string")
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
