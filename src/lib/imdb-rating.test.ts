import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatRating, imdbTitleUrl, parseOmdbRating } from "./imdb-rating.ts";

describe("IMDb ratings", () => {
  it("reads the rating from an OMDb response", () => {
    assert.equal(parseOmdbRating({ Response: "True", imdbRating: "8.5" }), 8.5);
    assert.equal(parseOmdbRating({ Response: "True", imdbRating: "7" }), 7);
    assert.equal(parseOmdbRating({ Response: "True", imdbRating: "10.0" }), 10);
  });

  it("returns null for missing, unknown or odd values", () => {
    assert.equal(parseOmdbRating({ Response: "True", imdbRating: "N/A" }), null);
    assert.equal(parseOmdbRating({ Response: "False", Error: "Invalid API key!" }), null);
    assert.equal(parseOmdbRating({ Response: "True", imdbRating: "11" }), null);
    assert.equal(parseOmdbRating({ Response: "True", imdbRating: "<b>9</b>" }), null);
    assert.equal(parseOmdbRating(null), null);
  });

  it("formats ratings and links", () => {
    assert.equal(formatRating(7), "7.0");
    assert.equal(imdbTitleUrl("tt0078748"), "https://www.imdb.com/title/tt0078748/");
  });
});
