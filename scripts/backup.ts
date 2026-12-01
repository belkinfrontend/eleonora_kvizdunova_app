// Saves every game as JSON to backups/<time>/.
import { mkdir, writeFile } from "node:fs/promises";
import { serializeGame } from "../src/lib/game-draft.ts";
import { listGames } from "../src/lib/game-store.ts";
import { closeDatabase } from "../src/lib/mongodb.ts";

const time = new Date().toISOString().replace(/[:.]/g, "-");
const folder = new URL(`../backups/${time}/`, import.meta.url);

try {
  const games = await listGames();
  await mkdir(folder, { recursive: true });
  for (const game of games) {
    await writeFile(new URL(`${game.id}.json`, folder), serializeGame(game));
  }
  console.log(`Saved ${games.length} games to backups/${time}.`);
} finally {
  await closeDatabase();
}
