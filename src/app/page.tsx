import { GameCard } from "@/components/GameCard";
import { getGames } from "@/lib/games";

export default function HomePage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Quiz events
      </h1>
      <p className="mt-2 max-w-prose text-muted">
        Choose a quiz to see the movies that came up.
      </p>
      <ul role="list" className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6">
        {getGames().map((game) => (
          <li key={game.id}>
            <GameCard game={game} />
          </li>
        ))}
      </ul>
    </>
  );
}
