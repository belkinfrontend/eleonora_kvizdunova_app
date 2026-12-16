import { GameCard } from "@/components/GameCard";
import { getGames } from "@/lib/games";
import { publicPage } from "@/lib/metadata";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// Saved games appear right away; this also picks up changes made elsewhere.
export const revalidate = 86400;

export const metadata = publicPage({
  title: SITE_NAME,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
  path: "/",
});

export default async function HomePage() {
  const games = await getGames();

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Quiz events
      </h1>
      <p className="mt-2 max-w-prose text-muted">
        Choose a quiz to see the movies that came up.
      </p>
      <ul role="list" className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6">
        {games.map((game) => (
          <li key={game.id}>
            <GameCard game={game} />
          </li>
        ))}
      </ul>
    </>
  );
}
