"use server";

import { revalidatePath } from "next/cache";
import { isNewGame, isStorable, serializeGame } from "@/lib/game-draft";
import { insertGame, updateMovies, type StoreResult } from "@/lib/game-store";
import { getCurrentUser } from "@/lib/auth";
import type { Game } from "@/types";

export type SaveResult =
  | StoreResult
  | { type: "loggedOut" }
  | { type: "forbidden" }
  | { type: "invalid" }
  | { type: "unavailable" };

// Anyone can call this with any input, so nothing here trusts the page.
export async function saveGame(input: unknown): Promise<SaveResult> {
  if (!isStorable(input)) {
    return { type: "invalid" };
  }

  // Serializing drops any fields that do not belong to a game.
  const game: Game = {
    ...JSON.parse(serializeGame(input)),
    version: input.version,
  };

  try {
    const user = await getCurrentUser();
    if (!user) {
      return { type: "loggedOut" };
    }
    if (!user.isAdmin) {
      return { type: "forbidden" };
    }
    const result = isNewGame(game)
      ? await insertGame(game)
      : await updateMovies(game);
    if (result.type === "saved") {
      revalidatePath("/");
      // Every game page shows how often its movies were asked in all games.
      revalidatePath("/games/[gameId]", "page");
    }
    return result;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Saving ${game.id} failed: ${reason}`);
    return { type: "unavailable" };
  }
}
