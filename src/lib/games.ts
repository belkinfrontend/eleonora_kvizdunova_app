import { cache } from "react";
import { isGameId } from "@/lib/game-draft";
import { findGame, listGames } from "@/lib/game-store";

/** All games, newest first. */
export const getGames = cache(listGames);

export const getGameById = cache(async (id: string) =>
  // Skips the database for URLs that cannot be a game.
  isGameId(id) ? findGame(id) : null,
);
