import { formatDate, formatMovieCount } from "@/lib/format";
import { getGameById, getGames } from "@/lib/games";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";
import { SITE_NAME } from "@/lib/site";
import { getMovieDetails } from "@/lib/tmdb";

export const alt = `A movie quiz on ${SITE_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
// Same schedule as the game page.
export const revalidate = 86400;

export async function generateStaticParams() {
  return (await getGames()).map((game) => ({ gameId: game.id }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const game = await getGameById(gameId);
  if (!game) {
    return renderOgImage({ title: SITE_NAME, subtitle: "Movie quizzes" });
  }
  const movies = game.movies
    .toSorted((a, b) => a.releaseYear - b.releaseYear)
    .slice(0, 4);
  const posters = await Promise.all(
    movies.map(async (movie) => {
      if (movie.poster) {
        return movie.poster;
      }
      const details = movie.tmdbId ? await getMovieDetails(movie.tmdbId) : null;
      return details?.posterUrl ?? null;
    }),
  );

  return renderOgImage({
    eyebrow: "Movie quiz",
    title: game.title,
    subtitle: `${formatDate(game.date)} · ${formatMovieCount(game.movies.length)}`,
    posters: posters.filter((poster) => poster !== null),
  });
}
