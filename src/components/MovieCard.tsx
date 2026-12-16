import { MoviePoster } from "@/components/MoviePoster";
import { MovieStatus } from "@/components/MovieStatus";
import { MovieTitle } from "@/components/MovieTitle";
import { Watchers } from "@/components/Watchers";
import { getMovieKey } from "@/lib/movie-status";
import { getMovieDetails } from "@/lib/tmdb";
import type { Movie } from "@/types";

export async function MovieCard({ movie }: { movie: Movie }) {
  const details = movie.tmdbId ? await getMovieDetails(movie.tmdbId) : null;
  const poster = movie.poster ?? details?.posterUrl ?? null;
  const title = details?.title ?? movie.title;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface">
      <MoviePoster
        src={poster}
        alt={`Poster for ${title}`}
        sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw"
      />
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <MovieTitle titles={details} fallback={movie.title} />
        <p className="text-sm text-muted">{movie.releaseYear}</p>
        <Watchers movieKey={getMovieKey(movie)} />
        <MovieStatus movieKey={getMovieKey(movie)} movieTitle={title} />
      </div>
    </article>
  );
}
