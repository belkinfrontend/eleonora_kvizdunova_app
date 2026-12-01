// Adds the games from src/data/games that the database does not have yet.
// Existing games are never changed.
import { readdir, readFile } from "node:fs/promises";
import { toDocument } from "../src/lib/game-store.ts";
import { isGame } from "../src/lib/game-draft.ts";
import { closeDatabase, getGamesCollection } from "../src/lib/mongodb.ts";

const folder = new URL("../src/data/games/", import.meta.url);

try {
  for (const file of await readdir(folder)) {
    const game: unknown = {
      ...JSON.parse(await readFile(new URL(file, folder), "utf8")),
      version: 1,
    };
    if (!isGame(game)) {
      throw new Error(`${file} is not a valid game.`);
    }
    const result = await getGamesCollection().updateOne(
      { _id: game.id },
      { $setOnInsert: toDocument(game) },
      { upsert: true },
    );
    console.log(`${game.id}: ${result.upsertedCount ? "added" : "exists"}`);
  }
} finally {
  await closeDatabase();
}
