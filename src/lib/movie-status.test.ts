import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countAskedByMovie } from "./movie-status.ts";

describe("asked count", () => {
  const movie = (id: string, tmdbId: number | null) => ({ id, tmdbId });

  it("counts games per movie across all games", () => {
    const counts = countAskedByMovie([
      { movies: [movie("alien", 348), movie("matrix", 603)] },
      { movies: [movie("alien-again", 348)] },
      { movies: [] },
    ]);
    assert.deepEqual(counts, { "tmdb-348": 2, "tmdb-603": 1 });
  });

  it("counts a movie listed twice in one game once", () => {
    const counts = countAskedByMovie([
      { movies: [movie("a", 348), movie("b", 348)] },
    ]);
    assert.equal(counts["tmdb-348"], 1);
  });

  it("keeps movies without a TMDB ID apart", () => {
    const counts = countAskedByMovie([
      { movies: [movie("home-video", null)] },
      { movies: [movie("home-video", null), movie("other", null)] },
    ]);
    assert.deepEqual(counts, { "local-home-video": 2, "local-other": 1 });
  });
});
