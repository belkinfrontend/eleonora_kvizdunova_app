import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { logOut } from "@/app/login/actions";
import { GameEditor } from "@/components/manage/GameEditor";
import { secondaryButton } from "@/components/manage/styles";
import { getGames } from "@/lib/games";
import { hasSession } from "@/lib/session";
import { getTitlesById } from "@/lib/tmdb";

export const metadata: Metadata = { title: "Manage movies" };

export default async function ManagePage() {
  if (!(await hasSession())) {
    redirect("/login");
  }
  const games = await getGames();
  const titles = await getTitlesById(
    games.flatMap((game) => game.movies.flatMap((movie) => movie.tmdbId ?? [])),
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Manage movies
        </h1>
        <form action={logOut}>
          <button type="submit" className={secondaryButton}>
            Log out
          </button>
        </form>
      </div>
      <p className="mt-2 max-w-prose text-muted">
        Changes stay in this browser until you save them. Saving updates the
        site for everyone.
      </p>
      <noscript>
        <p className="mt-8">Turn on JavaScript to edit games.</p>
      </noscript>
      <GameEditor published={games} titles={titles} />
    </>
  );
}
