import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Game } from "@/types";
import {
  createGroupId,
  findUnwatchedByAll,
  getWatchers,
  isGroupId,
  isUnwatchedByGroup,
  normalizeGroupInput,
  validateGroup,
  type Circle,
} from "./groups.ts";

describe("group rules", () => {
  it("normalizes and validates names and descriptions", () => {
    const input = normalizeGroupInput("  Horror   fans ", " Late  night ");
    assert.deepEqual(input, { name: "Horror fans", description: "Late night" });
    assert.deepEqual(validateGroup(input), {});
    assert.deepEqual(validateGroup({ name: "Киноклуб", description: "" }), {});
    assert.ok(validateGroup({ name: "", description: "" }).name);
    assert.ok(validateGroup({ name: "x".repeat(61), description: "" }).name);
    assert.ok(validateGroup({ name: "Ok", description: "x".repeat(201) }).description);
    assert.ok(validateGroup({ name: "a‮b", description: "" }).name);
  });

  it("builds unique, readable IDs", () => {
    assert.equal(createGroupId("Horror Fans!", []), "horror-fans");
    assert.equal(createGroupId("Киноклуб", []), "group");
    assert.equal(createGroupId("Киноклуб", ["group", "group-2"]), "group-3");
    assert.equal(createGroupId("Amélie", ["amelie"]), "amelie-2");
    assert.ok(isGroupId(createGroupId("x".repeat(100), [])));
    assert.equal(isGroupId("../x"), false);
    assert.equal(isGroupId({ $ne: null }), false);
  });
});

describe("who watched what", () => {
  const circle: Circle = {
    groups: [
      { id: "a", name: "A", memberIds: ["me", "dima", "anya"] },
      { id: "b", name: "B", memberIds: ["me", "oleg"] },
    ],
    people: {
      me: { id: "me", displayName: "Me", avatarUrl: "", isYou: true },
      dima: { id: "dima", displayName: "Dima", avatarUrl: "", isYou: false },
      anya: { id: "anya", displayName: "Anya", avatarUrl: "", isYou: false },
      oleg: { id: "oleg", displayName: "Oleg", avatarUrl: "", isYou: false },
    },
    // The server's copy of my own statuses is ignored in favor of the live one.
    watched: { "tmdb-1": ["anya", "me", "oleg"], "tmdb-2": ["oleg"] },
  };
  const names = (people: { displayName: string }[]) =>
    people.map((person) => person.displayName);

  it("lists watchers from all groups, you first, using your live status", () => {
    assert.deepEqual(names(getWatchers(circle, "tmdb-1", {})), ["Anya", "Oleg"]);
    assert.deepEqual(
      names(getWatchers(circle, "tmdb-1", { "tmdb-1": "watched" })),
      ["Me", "Anya", "Oleg"],
    );
    assert.deepEqual(names(getWatchers(circle, "tmdb-9", {})), []);
  });

  it("limits watchers to one group", () => {
    assert.deepEqual(names(getWatchers(circle, "tmdb-1", {}, "a")), ["Anya"]);
    assert.deepEqual(names(getWatchers(circle, "tmdb-1", {}, "missing")), []);
  });

  it("knows what nobody in a group has watched", () => {
    assert.equal(isUnwatchedByGroup(circle, "a", "tmdb-2", {}), true);
    assert.equal(isUnwatchedByGroup(circle, "b", "tmdb-2", {}), false);
    assert.equal(
      isUnwatchedByGroup(circle, "a", "tmdb-2", { "tmdb-2": "watched" }),
      false,
    );
  });

  it("finds movies no member has watched, by game", () => {
    const movie = (tmdbId: number, releaseYear: number) => ({
      id: `tmdb-${tmdbId}`,
      tmdbId,
      title: "Movie",
      releaseYear,
      poster: null,
    });
    const games: Game[] = [
      { id: "one", title: "One", date: "2026-12-01", version: 1, movies: [movie(1, 2001), movie(2, 1990)] },
      { id: "two", title: "Two", date: "2026-12-02", version: 1, movies: [movie(1, 2001)] },
    ];
    const result = findUnwatchedByAll(games, new Set(["tmdb-1"]));
    assert.deepEqual(
      result.map((game) => [game.id, game.movies.map((m) => m.tmdbId)]),
      [["one", [2]]],
    );
  });
});
