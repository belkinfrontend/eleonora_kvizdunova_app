import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Game, MovieSearchResult } from "@/types";
import {
  createEditorState,
  createGameId,
  editorReducer,
  getAllGames,
  getSelectedGame,
  hasChanges,
  hasConflict,
  isNewGame,
  isStorable,
  parseDrafts,
  serializeGame,
  validateNewGame,
  type EditorAction,
  type EditorState,
} from "./game-draft.ts";

const alien: MovieSearchResult = {
  tmdbId: 348,
  title: "Alien",
  originalTitle: null,
  originalLanguage: "en",
  releaseYear: 1979,
  posterUrl: "https://image.tmdb.org/t/p/w185/alien.jpg",
};

const published: Game[] = [
  {
    id: "older",
    title: "Older",
    date: "2026-10-01",
    version: 3,
    movies: [
      {
        id: "unmatched",
        tmdbId: null,
        title: "The  Matrix",
        releaseYear: 1999,
        poster: "/posters/matrix.jpg",
      },
    ],
  },
  { id: "newer", title: "Newer", date: "2026-11-01", movies: [], version: 1 },
];

function run(state: EditorState, ...actions: EditorAction[]): EditorState {
  return actions.reduce(editorReducer, state);
}

function start(): EditorState {
  return createEditorState(published, []);
}

describe("adding and removing movies", () => {
  it("selects the newest game and adds a movie to it only", () => {
    const state = run(start(), { type: "addMovie", result: alien });
    assert.equal(state.selectedGameId, "newer");
    assert.deepEqual(getSelectedGame(state)?.movies, [
      {
        id: "tmdb-348",
        tmdbId: 348,
        title: "Alien",
        releaseYear: 1979,
        poster: null,
      },
    ]);
    assert.equal(hasChanges(state, "newer"), true);
    assert.equal(hasChanges(state, "older"), false);
    assert.equal(published[1].movies.length, 0, "input is not mutated");
  });

  it("rejects the same TMDB ID even if the title differs", () => {
    const state = run(start(), { type: "addMovie", result: alien });
    const again = run(state, {
      type: "addMovie",
      result: { ...alien, title: "Чужой", releaseYear: 1980 },
    });
    assert.equal(again, state);
  });

  it("rejects a matching title and year when there is no TMDB ID", () => {
    const state = run(start(), { type: "selectGame", gameId: "older" });
    const matrix = { ...alien, tmdbId: 603, title: " the matrix ", releaseYear: 1999 };
    assert.equal(run(state, { type: "addMovie", result: matrix }), state);

    const remake = { ...matrix, releaseYear: 2030 };
    const next = run(state, { type: "addMovie", result: remake });
    assert.equal(getSelectedGame(next)?.movies.length, 2);
  });

  it("allows remakes with the same title and year but another TMDB ID", () => {
    const state = run(
      start(),
      { type: "addMovie", result: alien },
      { type: "addMovie", result: { ...alien, tmdbId: 999 } },
    );
    assert.equal(getSelectedGame(state)?.movies.length, 2);
  });

  it("allows the same movie in two games", () => {
    const state = run(
      start(),
      { type: "addMovie", result: alien },
      { type: "selectGame", gameId: "older" },
      { type: "addMovie", result: alien },
    );
    assert.equal(state.drafts.length, 2);
  });

  it("drops the draft when the changes are undone", () => {
    const state = run(
      start(),
      { type: "addMovie", result: alien },
      { type: "removeMovie", movieId: "tmdb-348" },
    );
    assert.deepEqual(state.drafts, []);
  });
});

describe("new games", () => {
  it("creates, selects and discards a game", () => {
    const created = run(start(), {
      type: "createGame",
      title: "  Winter   Quiz ",
      date: "2026-12-05",
    });
    assert.equal(created.selectedGameId, "winter-quiz");
    assert.equal(getSelectedGame(created)?.title, "Winter Quiz");
    assert.equal(isNewGame(created.drafts[0]), true);

    const edited = run(
      created,
      { type: "addMovie", result: alien },
      { type: "removeMovie", movieId: "tmdb-348" },
    );
    assert.equal(hasChanges(edited, "winter-quiz"), true, "still a draft");

    const discarded = run(edited, { type: "discardChanges" });
    assert.equal(getAllGames(discarded).length, 2);
    assert.equal(discarded.selectedGameId, "newer");
  });

  it("ignores invalid input", () => {
    const state = start();
    const title = " ";
    assert.equal(
      run(state, { type: "createGame", title, date: "2026-12-05" }),
      state,
    );
    assert.equal(validateNewGame("x".repeat(81), "2026-12-05")?.field, "title");
    assert.equal(validateNewGame("Quiz", "2026-02-31")?.field, "date");
    assert.equal(validateNewGame("Quiz", "")?.field, "date");
    assert.equal(validateNewGame("Quiz", "2026-12-05"), null);
  });

  it("builds unique IDs", () => {
    const date = "2026-12-05";
    assert.equal(createGameId("Amélie & Co!", date, []), "amelie-co");
    assert.equal(createGameId("Киноквиз", date, []), "quiz-2026-12-05");
    assert.equal(createGameId("Квиз 5", date, []), "quiz-2026-12-05");
    assert.equal(createGameId("!!!", date, []), "quiz-2026-12-05");
    assert.equal(createGameId("Quiz", date, ["quiz", "quiz-2"]), "quiz-3");
    assert.equal(createGameId("constructor", date, []), "constructor");
  });
});

describe("drafts and published games", () => {
  it("discards changes to a published game", () => {
    const state = run(
      start(),
      { type: "addMovie", result: alien },
      { type: "discardChanges" },
    );
    assert.deepEqual(state, start());
  });

  it("drops a draft once it has been published", () => {
    const { drafts } = run(start(), { type: "addMovie", result: alien });
    const next = createEditorState([published[0], { ...drafts[0], version: 2 }], drafts);
    assert.deepEqual(next.drafts, []);
  });

  it("detects that the published game changed", () => {
    const { drafts } = run(start(), { type: "addMovie", result: alien });
    assert.equal(hasConflict(createEditorState(published, drafts), "newer"), false);

    const renamed = [published[0], { ...published[1], version: 2 }];
    const state = createEditorState(renamed, drafts);
    assert.equal(hasConflict(state, "newer"), true);

    const edited = run(state, { type: "addMovie", result: { ...alien, tmdbId: 1 } });
    assert.equal(hasConflict(edited, "newer"), true, "editing keeps the warning");
  });
});

describe("JSON", () => {
  it("exports only known fields and keeps local posters", () => {
    const game = { ...published[0], extra: "x" };
    const json = serializeGame(game);
    assert.deepEqual({ ...JSON.parse(json), version: 3 }, published[0]);
    assert.ok(!json.includes("version"));
    assert.ok(json.endsWith("}\n"));
  });

  it("restores valid drafts and drops malformed ones", () => {
    const { drafts } = run(start(), { type: "addMovie", result: alien });
    assert.deepEqual(parseDrafts(JSON.stringify(drafts)), drafts);
    assert.deepEqual(parseDrafts(null), []);
    assert.deepEqual(parseDrafts("{oops"), []);
    assert.deepEqual(parseDrafts('{"a":1}'), []);

    const bad = { ...drafts[0], date: "soon" };
    const old = { game: drafts[0], base: null };
    const stored = JSON.stringify([null, bad, old, ...drafts]);
    assert.deepEqual(parseDrafts(stored), drafts);
  });
});

describe("saving", () => {
  it("publishes the saved game and drops the draft", () => {
    const state = run(start(), { type: "addMovie", result: alien });
    const [submitted] = state.drafts;
    const saved = { ...submitted, version: 2 };
    const next = run(state, { type: "gameSaved", submitted, saved });
    assert.deepEqual(next.drafts, []);
    assert.deepEqual(getSelectedGame(next), saved);
  });

  it("keeps edits made while saving, based on the saved version", () => {
    const state = run(start(), { type: "addMovie", result: alien });
    const [submitted] = state.drafts;
    const next = run(
      state,
      { type: "addMovie", result: { ...alien, tmdbId: 1 } },
      { type: "gameSaved", submitted, saved: { ...submitted, version: 2 } },
    );
    assert.equal(next.drafts[0].movies.length, 2);
    assert.equal(next.drafts[0].version, 2);
    assert.equal(hasConflict(next, "newer"), false);
  });

  it("follows a new game to the ID the server chose", () => {
    const state = run(start(), {
      type: "createGame",
      title: "Winter",
      date: "2026-12-05",
    });
    const [submitted] = state.drafts;
    const saved = { ...submitted, id: "winter-2", version: 1 };
    const next = run(state, { type: "gameSaved", submitted, saved });
    assert.equal(next.selectedGameId, "winter-2");
    assert.deepEqual(next.drafts, []);
  });

  it("leaves another selected game alone", () => {
    const state = run(start(), { type: "addMovie", result: alien });
    const [submitted] = state.drafts;
    const next = run(
      state,
      { type: "selectGame", gameId: "older" },
      { type: "gameSaved", submitted, saved: { ...submitted, version: 2 } },
    );
    assert.equal(next.selectedGameId, "older");
  });

  it("reports a conflict and resolves it by discarding", () => {
    const theirs = { ...published[1], version: 2 };
    const state = run(
      start(),
      { type: "addMovie", result: alien },
      { type: "publishedChanged", game: theirs },
    );
    assert.equal(hasConflict(state, "newer"), true);

    const discarded = run(state, { type: "discardChanges" });
    assert.deepEqual(getSelectedGame(discarded), theirs);
  });
});

describe("server validation", () => {
  const [draft] = run(start(), { type: "addMovie", result: alien }).drafts;
  const [movie] = draft.movies;

  it("accepts valid games", () => {
    assert.equal(isStorable(draft), true);
    assert.equal(isStorable(published[1]), true);
    const local = { ...movie, poster: "/posters/alien.jpg" };
    assert.equal(isStorable({ ...draft, movies: [local] }), true);
  });

  it("rejects everything else", () => {
    const bad: unknown[] = [
      null,
      "game",
      { ...draft, id: { $ne: null } },
      { ...draft, id: "../x" },
      { ...draft, version: { $gt: 0 } },
      { ...draft, version: -1 },
      { ...draft, title: " Padded " },
      { ...draft, title: "x".repeat(81) },
      { ...draft, date: "2026-02-31" },
      { ...draft, movies: [movie, { ...movie, id: "other" }] },
      { ...draft, movies: [movie, { ...movie, tmdbId: 5 }] },
      { ...draft, movies: [{ ...movie, title: " " }] },
      { ...draft, movies: [{ ...movie, releaseYear: 12 }] },
      { ...draft, movies: [{ ...movie, poster: "https://example.com/a.jpg" }] },
      { ...draft, movies: [{ ...movie, poster: "//example.com/a.jpg" }] },
      {
        ...draft,
        movies: Array.from({ length: 201 }, (_, index) => ({
          ...movie,
          id: `m${index}`,
          tmdbId: index,
        })),
      },
    ];
    for (const value of bad) {
      assert.equal(isStorable(value), false, JSON.stringify(value)?.slice(0, 80));
    }
  });
});
