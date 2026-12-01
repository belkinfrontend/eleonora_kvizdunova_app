import autumnClassics from "@/data/games/autumn-classics.json";
import sciFiNight from "@/data/games/sci-fi-night.json";
import type { Game } from "@/types";

const games: Game[] = [autumnClassics, sciFiNight];

/** All games, newest first. */
export function getGames(): Game[] {
  return games.toSorted((a, b) => b.date.localeCompare(a.date));
}

export function getGameById(id: string): Game | undefined {
  return games.find((game) => game.id === id);
}
