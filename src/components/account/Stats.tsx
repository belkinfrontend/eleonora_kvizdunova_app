import Link from "next/link";
import { panel } from "@/components/manage/styles";
import {
  MOVIE_STATUSES,
  toPercent,
  type UserStats,
} from "@/lib/movie-status";

export function Stats({ stats }: { stats: UserStats }) {
  const { total, counts, games } = stats;
  const percent = toPercent(counts.watched, total);

  return (
    <section aria-labelledby="stats-heading" className={panel}>
      <h2 id="stats-heading" className="text-2xl font-semibold">
        Your statistics
      </h2>
      <p className="mt-2">
        You have watched <strong>{counts.watched}</strong> of {total} movies
        from the quizzes ({percent}%).
      </p>
      <Bar percent={percent} />

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        {MOVIE_STATUSES.map(({ value, label }) => (
          <div key={value} className="rounded-md border border-line p-3">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-2xl font-semibold">{counts[value]}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-6 text-xl font-semibold">By quiz</h3>
      {games.length === 0 ? (
        <p className="mt-2 text-muted">There are no quizzes yet.</p>
      ) : (
        <ul role="list" className="mt-2 divide-y divide-line">
          {games.map((game) => (
            <li key={game.id} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <Link
                  href={`/games/${game.id}`}
                  className="font-medium underline underline-offset-4"
                >
                  {game.title}
                </Link>
                <span className="text-sm text-muted">
                  {game.watched} of {game.total} watched (
                  {toPercent(game.watched, game.total)}%)
                </span>
              </div>
              <Bar percent={toPercent(game.watched, game.total)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The numbers are in the text; the bar only shows them. */
function Bar({ percent }: { percent: number }) {
  return (
    <div
      aria-hidden="true"
      className="mt-2 h-2 overflow-hidden rounded-full bg-placeholder"
    >
      <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
    </div>
  );
}
