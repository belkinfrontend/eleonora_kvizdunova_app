"use server";

import { revalidatePath } from "next/cache";
import { isNewGame, isStorable, serializeGame } from "@/lib/game-draft";
import { insertGame, updateMovies, type StoreResult } from "@/lib/game-store";
import { hasSession } from "@/lib/session";
import type { Game } from "@/types";

export type SaveResult =
  | StoreResult
  | { type: "loggedOut" }
  | { type: "invalid" }
  | { type: "unavailable" };

// Anyone can call this with any input, so nothing here trusts the page.
export async function saveGame(input: unknown): Promise<SaveResult> {
  if (!(await hasSession())) {
    return { type: "loggedOut" };
  }
  if (!isStorable(input)) {
    return { type: "invalid" };
  }

  // Serializing drops any fields that do not belong to a game.
  const game: Game = {
    ...JSON.parse(serializeGame(input)),
    version: input.version,
  };

  try {
    const result = isNewGame(game)
      ? await insertGame(game)
      : await updateMovies(game);
    if (result.type === "saved") {
      revalidatePath("/");
      revalidatePath(`/games/${result.game.id}`);
    }
    return result;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Saving ${game.id} failed: ${reason}`);
    return { type: "unavailable" };
  }
}
