// Rules for groups and for who in them has watched what. Pure functions,
// used by both the browser and the server.

import { getMovieKey, type StatusMap } from "./movie-status.ts";
import type { Game, Movie } from "@/types";

export const MAX_GROUP_NAME_LENGTH = 60;
export const MAX_GROUP_DESCRIPTION_LENGTH = 200;

export interface GroupInput {
  name: string;
  description: string;
}

export function normalizeGroupInput(name: string, description: string): GroupInput {
  const clean = (text: string) =>
    text.normalize("NFC").replace(/\s+/g, " ").trim();
  return { name: clean(name), description: clean(description) };
}

/** Error messages by field; empty when the group is valid. */
export function validateGroup({
  name,
  description,
}: GroupInput): Partial<Record<keyof GroupInput, string>> {
  const errors: Partial<Record<keyof GroupInput, string>> = {};
  if (name === "") {
    errors.name = "Enter a name.";
  } else if (name.length > MAX_GROUP_NAME_LENGTH) {
    errors.name = `Use ${MAX_GROUP_NAME_LENGTH} characters or fewer.`;
  }
  if (description.length > MAX_GROUP_DESCRIPTION_LENGTH) {
    errors.description = `Use ${MAX_GROUP_DESCRIPTION_LENGTH} characters or fewer.`;
  }
  for (const [field, text] of Object.entries({ name, description })) {
    if (/[\p{Cc}‪-‮⁦-⁩]/u.test(text)) {
      errors[field as keyof GroupInput] = "Remove the special characters.";
    }
  }
  return errors;
}

/** A readable address such as "horror-fans"; other alphabets get "group". */
export function createGroupId(name: string, takenIds: string[]): string {
  const latin = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const slug = latin
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)
    .replace(/-$/, "");
  const losesLetters = /\p{L}/u.test(latin.replace(/[a-z]/g, ""));
  const base = slug && !losesLetters ? slug : "group";

  let id = base;
  for (let suffix = 2; takenIds.includes(id); suffix++) {
    id = `${base}-${suffix}`;
  }
  return id;
}

export function isGroupId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9-]{1,80}$/.test(value);
}

// Who has watched what

/** Someone in one of the user's groups. Never their username or ID. */
export interface Person {
  /** Only meaningful within one response. */
  id: string;
  displayName: string;
  avatarUrl: string;
  isYou: boolean;
}

export interface CircleGroup {
  id: string;
  name: string;
  memberIds: string[];
}

/** The user's groups, their members, and who of them watched each movie. */
export interface Circle {
  groups: CircleGroup[];
  people: Record<string, Person>;
  /** Movie key to the IDs of people who watched it. */
  watched: Record<string, string[]>;
}

/**
 * People from the user's groups (or one group) who watched the movie, you
 * first. Your own status comes from `myStatuses`, so changes show at once.
 */
export function getWatchers(
  circle: Circle,
  movieKey: string,
  myStatuses: StatusMap,
  groupId?: string,
): Person[] {
  const allowed = groupId
    ? new Set(circle.groups.find((group) => group.id === groupId)?.memberIds)
    : null;
  const people = Object.values(circle.people).filter(
    (person) =>
      (!allowed || allowed.has(person.id)) &&
      (person.isYou
        ? myStatuses[movieKey] === "watched"
        : circle.watched[movieKey]?.includes(person.id)),
  );
  return people.toSorted((a, b) => Number(b.isYou) - Number(a.isYou));
}

/** True if nobody in the group has watched the movie. */
export function isUnwatchedByGroup(
  circle: Circle,
  groupId: string,
  movieKey: string,
  myStatuses: StatusMap,
): boolean {
  return getWatchers(circle, movieKey, myStatuses, groupId).length === 0;
}

export interface UnwatchedGame {
  id: string;
  title: string;
  movies: Movie[];
}

/** For each game, the movies none of the members has watched. */
export function findUnwatchedByAll(
  games: Game[],
  watchedKeys: Set<string>,
): UnwatchedGame[] {
  return games
    .map(({ id, title, movies }) => ({
      id,
      title,
      movies: movies
        .filter((movie) => !watchedKeys.has(getMovieKey(movie)))
        .toSorted((a, b) => a.releaseYear - b.releaseYear),
    }))
    .filter((game) => game.movies.length > 0);
}

// Bookings: "I'll watch it" claims within a group

export interface Booking {
  /** Short label of the member, as in Person.id. */
  personId: string;
  movieKey: string;
}

/**
 * Who booked each movie, you first. Bookings of former members and of
 * movies someone in the group has watched are left out.
 */
export function bookersByMovie(
  bookings: Booking[],
  people: Record<string, Person>,
  watchedKeys: Set<string>,
): Record<string, Person[]> {
  const result: Record<string, Person[]> = {};
  for (const { personId, movieKey } of bookings) {
    const person = people[personId];
    if (!person || watchedKeys.has(movieKey)) {
      continue;
    }
    const list = (result[movieKey] ??= []);
    if (!list.some((existing) => existing.id === person.id)) {
      list.push(person);
    }
  }
  for (const list of Object.values(result)) {
    list.sort((a, b) => Number(b.isYou) - Number(a.isYou));
  }
  return result;
}

/** Adds or removes you from a movie's bookers, for an instant update. */
export function toggleBooker(bookers: Person[], you: Person): Person[] {
  return bookers.some((person) => person.isYou)
    ? bookers.filter((person) => !person.isYou)
    : [you, ...bookers];
}
