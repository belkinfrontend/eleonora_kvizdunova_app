import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MovieList } from "@/components/MovieList";
import { formatDate, formatMovieCount } from "@/lib/format";
import { getGameById, getGames } from "@/lib/games";

// Saved games appear right away; this also picks up changes made elsewhere.
export const revalidate = 86400;

export async function generateStaticParams() {
  return (await getGames()).map((game) => ({ gameId: game.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/games/[gameId]">): Promise<Metadata> {
  const { gameId } = await params;
  const game = await getGameById(gameId);
  return { title: game?.title ?? "Page not found" };
}

export default async function GamePage({
  params,
}: PageProps<"/games/[gameId]">) {
  const { gameId } = await params;
  const game = await getGameById(gameId);

  if (!game) {
    notFound();
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm">
        <ol role="list" className="flex flex-wrap items-center gap-x-2">
          <li>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              Quiz events
            </Link>
          </li>
          <li className="flex items-center gap-x-2 text-muted">
            <span aria-hidden="true">/</span>
            <span aria-current="page">{game.title}</span>
          </li>
        </ol>
      </nav>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        {game.title}
      </h1>
      <p className="mt-2 text-muted">
        <time dateTime={game.date}>{formatDate(game.date)}</time>
      </p>
      <section aria-labelledby="movies-heading" className="mt-8">
        <div className="mb-4 flex flex-wrap items-baseline gap-x-3">
          <h2 id="movies-heading" className="text-2xl font-semibold">
            Movies
          </h2>
          <p className="text-muted">{formatMovieCount(game.movies.length)}</p>
        </div>
        <MovieList movies={game.movies} />
      </section>
    </>
  );
}
