import { MongoServerError } from "mongodb";
import { createGameId, isSameGame } from "./game-draft.ts";
import { getGamesCollection, type GameDocument } from "./mongodb.ts";
import type { Game } from "@/types";

const DUPLICATE_KEY = 11000;

export type StoreResult =
  | { type: "saved"; game: Game }
  | { type: "conflict"; current: Game | null };

/** All games, newest first. */
export async function listGames(): Promise<Game[]> {
  const documents = await getGamesCollection()
    .find()
    .sort({ date: -1, _id: 1 })
    .toArray();
  return documents.map(toGame);
}

export async function findGame(id: string): Promise<Game | null> {
  const document = await getGamesCollection().findOne({ _id: id });
  return document && toGame(document);
}

/** Saves a new game. If its ID is taken, the next free one is used. */
export async function insertGame(game: Game): Promise<StoreResult> {
  const takenIds: string[] = [];

  for (;;) {
    const id = createGameId(game.title, game.date, takenIds);
    const saved: Game = { ...game, id, version: 1 };
    try {
      await getGamesCollection().insertOne(toDocument(saved));
      return { type: "saved", game: saved };
    } catch (error) {
      if (!(error instanceof MongoServerError && error.code === DUPLICATE_KEY)) {
        throw error;
      }
    }

    // A retry after a lost response must not create a second copy.
    const existing = await findGame(id);
    if (existing && isSameGame(existing, saved)) {
      return { type: "saved", game: existing };
    }
    takenIds.push(id);
  }
}

/** Saves the movies only if nobody else changed the game in the meantime. */
export async function updateMovies(game: Game): Promise<StoreResult> {
  const updated = await getGamesCollection().findOneAndUpdate(
    { _id: game.id, version: game.version },
    {
      $set: { movies: game.movies, updatedAt: new Date() },
      $inc: { version: 1 },
    },
    { returnDocument: "after" },
  );
  if (updated) {
    return { type: "saved", game: toGame(updated) };
  }

  const current = await findGame(game.id);
  return current && isSameGame(current, game)
    ? { type: "saved", game: current }
    : { type: "conflict", current };
}

export function toDocument(game: Game): GameDocument {
  const { id, title, date, movies, version } = game;
  return { _id: id, title, date, movies, version, updatedAt: new Date() };
}

function toGame({ _id, title, date, movies, version }: GameDocument): Game {
  return { id: _id, title, date, movies, version };
}
