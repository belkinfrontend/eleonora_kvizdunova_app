"use server";

import { saveStatus } from "@/lib/account-store";
import { getCurrentUser } from "@/lib/auth";
import { listGames } from "@/lib/game-store";
import { deleteMovieBookings } from "@/lib/group-store";
import { getMovieKey, isMovieStatus } from "@/lib/movie-status";

export type StatusResult = {
  type: "saved" | "loggedOut" | "invalid" | "unavailable";
};

/** Sets or, with null, removes the user's status for a movie. */
export async function setStatus(
  movieKey: unknown,
  status: unknown,
): Promise<StatusResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { type: "loggedOut" };
    }
    if (
      typeof movieKey !== "string" ||
      (status !== null && !isMovieStatus(status))
    ) {
      return { type: "invalid" };
    }
    // Only movies that are in a game can be marked.
    const games = await listGames();
    const exists = games.some((game) =>
      game.movies.some((movie) => getMovieKey(movie) === movieKey),
    );
    if (!exists) {
      return { type: "invalid" };
    }
    await saveStatus(user.id, movieKey, status);
    if (status === "watched") {
      await deleteMovieBookings(user.id, movieKey);
    }
    return { type: "saved" };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Saving a status failed: ${reason}`);
    return { type: "unavailable" };
  }
}
