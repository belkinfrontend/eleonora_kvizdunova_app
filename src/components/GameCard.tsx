import Link from "next/link";
import { formatDate, formatMovieCount } from "@/lib/format";
import type { Game } from "@/types";

export function GameCard({ game }: { game: Game }) {
  return (
    <article className="relative h-full rounded-lg border border-line bg-surface p-5 transition-colors hover:border-accent">
      <h2 className="text-xl font-semibold">
        {/* The link's ::after covers the card, so the whole card is clickable. */}
        <Link
          href={`/games/${game.id}`}
          className="underline-offset-4 after:absolute after:inset-0 after:rounded-lg hover:underline"
        >
          {game.title}
        </Link>
      </h2>
      <p className="mt-2 text-muted">
        <time dateTime={game.date}>{formatDate(game.date)}</time>
      </p>
      <p className="mt-4 font-medium text-accent">
        {formatMovieCount(game.movies.length)}
      </p>
    </article>
  );
}
