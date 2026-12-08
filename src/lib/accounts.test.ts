import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Game } from "@/types";
import { computeStats, getMovieKey, toPercent } from "./movie-status.ts";
import { hashPassword, verifyPassword } from "./password.ts";
import {
  getAvatarUrl,
  isAvatar,
  normalizeDisplayName,
  normalizeUsername,
  parseUsernameList,
  safeNextPath,
  validateDisplayName,
  validatePassword,
  validateUsername,
} from "./users.ts";

// Small settings keep the tests fast; the default ones are tested once.
const fast = { N: 2 ** 10, r: 8, p: 1 };

describe("passwords", () => {
  it("verifies the right password only", async () => {
    const hash = await hashPassword("correct horse", fast);
    assert.match(hash, /^scrypt\$1024\$8\$1\$/);
    assert.ok(!hash.includes("correct"));
    assert.equal(await verifyPassword("correct horse", hash), true);
    assert.equal(await verifyPassword("correct horse ", hash), false);
    assert.equal(await verifyPassword("", hash), false);
  });

  it("uses a new salt every time", async () => {
    const one = await hashPassword("same password", fast);
    const two = await hashPassword("same password", fast);
    assert.notEqual(one, two);
  });

  it("treats equivalent Unicode forms as the same password", async () => {
    const hash = await hashPassword("café-pass", fast);
    assert.equal(await verifyPassword("café-pass", hash), true);
  });

  it("rejects damaged or unknown hashes", async () => {
    const hash = await hashPassword("password1", fast);
    const parts = hash.split("$");
    const damaged = [
      "",
      "password1",
      hash.replace("scrypt", "md5"),
      [...parts.slice(0, 5), "AAAA"].join("$"),
      [parts[0], "1000", ...parts.slice(2)].join("$"),
      [parts[0], String(2 ** 30), ...parts.slice(2)].join("$"),
      `${hash}$x`,
    ];
    for (const value of damaged) {
      assert.equal(await verifyPassword("password1", value), false, value);
    }
  });

  it("uses the recommended settings by default", async () => {
    const hash = await hashPassword("password1");
    assert.match(hash, /^scrypt\$131072\$8\$1\$/);
    assert.equal(await verifyPassword("password1", hash), true);
  });
});

describe("account rules", () => {
  it("checks usernames", () => {
    assert.equal(normalizeUsername("  Anna.K "), "anna.k");
    for (const name of ["anna", "a_b-c.d", "x".repeat(30)]) {
      assert.equal(validateUsername(name), null, name);
    }
    for (const name of ["ab", "x".repeat(31), "Anna", "анна", "a b", "a@b"]) {
      assert.notEqual(validateUsername(name), null, name);
    }
  });

  it("checks passwords", () => {
    assert.notEqual(validatePassword("short"), null);
    assert.equal(validatePassword("12345678"), null);
    assert.notEqual(validatePassword("x".repeat(129)), null);
  });

  it("checks display names", () => {
    assert.equal(normalizeDisplayName("  Анна   К. "), "Анна К.");
    assert.equal(validateDisplayName("Анна 🎬"), null);
    assert.equal(validateDisplayName("👩‍👩‍👧".repeat(10)), null);
    assert.notEqual(validateDisplayName(""), null);
    assert.notEqual(validateDisplayName("x".repeat(41)), null);
    assert.notEqual(validateDisplayName("evil‮txt"), null);
    assert.notEqual(validateDisplayName("a\u0000b"), null);
  });

  it("only returns to paths on this site", () => {
    assert.equal(safeNextPath("/games/quiz?x=1"), "/games/quiz?x=1");
    assert.equal(safeNextPath("/"), "/");
    const unsafe = [
      undefined,
      "",
      "games",
      "//evil.example",
      "/\\evil.example",
      "https://evil.example",
      "/a b",
      `/${"x".repeat(200)}`,
    ];
    for (const value of unsafe) {
      assert.equal(safeNextPath(value), "/", String(value));
    }
  });

  it("reads the admin list", () => {
    assert.deepEqual(parseUsernameList(" Anna, ,bob "), ["anna", "bob"]);
    assert.deepEqual(parseUsernameList(undefined), []);
  });

  it("accepts only known avatar styles and plain seeds", () => {
    const avatar = { style: "thumbs", seed: "a1b2c3d4e5f6a7b8" };
    assert.equal(isAvatar(avatar), true);
    assert.equal(
      getAvatarUrl({ style: "thumbs", seed: "a1b2c3d4e5f6a7b8" }),
      "https://api.dicebear.com/11.x/thumbs/svg?seed=a1b2c3d4e5f6a7b8",
    );
    assert.equal(isAvatar({ ...avatar, style: "adventurer" }), false);
    assert.equal(isAvatar({ ...avatar, seed: "x&size=9" }), false);
    assert.equal(isAvatar(null), false);
  });
});

describe("statistics", () => {
  const movie = (tmdbId: number | null, id = `tmdb-${tmdbId}`) => ({
    id,
    tmdbId,
    title: "Movie",
    releaseYear: 2000,
    poster: null,
  });
  const games: Game[] = [
    {
      id: "one",
      title: "One",
      date: "2026-12-01",
      version: 1,
      movies: [movie(1), movie(2), movie(null, "local")],
    },
    {
      id: "two",
      title: "Two",
      date: "2026-12-02",
      version: 1,
      movies: [movie(1), movie(3)],
    },
  ];

  it("keys movies the same way in every game", () => {
    assert.equal(getMovieKey(movie(1)), "tmdb-1");
    assert.equal(getMovieKey(movie(null, "tmdb-1")), "local-tmdb-1");
  });

  it("counts each movie once and ignores removed movies", () => {
    const stats = computeStats(games, {
      "tmdb-1": "watched",
      "local-local": "watched",
      "tmdb-3": "want",
      "tmdb-99": "watched",
    });
    assert.equal(stats.total, 4);
    assert.deepEqual(stats.counts, { watched: 2, want: 1, notInterested: 0 });
    assert.deepEqual(
      stats.games.map(({ id, watched, total }) => [id, watched, total]),
      [
        ["one", 2, 3],
        ["two", 1, 2],
      ],
    );
  });

  it("rounds percentages and handles no movies", () => {
    assert.equal(toPercent(1, 3), 33);
    assert.equal(toPercent(0, 0), 0);
  });
});
