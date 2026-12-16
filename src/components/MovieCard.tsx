import { ImdbRating } from "@/components/ImdbRating";
import { MoviePoster } from "@/components/MoviePoster";
import { MovieStatus } from "@/components/MovieStatus";
import { MovieTitle } from "@/components/MovieTitle";
import { Watchers } from "@/components/Watchers";
import { getMovieKey } from "@/lib/movie-status";
import { getImdbInfo } from "@/lib/imdb";
import { getMovieDetails } from "@/lib/tmdb";
import type { Movie } from "@/types";

interface MovieCardProps {
  movie: Movie;
  /** In how many games the movie was asked, this one included. */
  asked: number;
}

export async function MovieCard({ movie, asked }: MovieCardProps) {
  const [details, imdb] = await Promise.all([
    movie.tmdbId ? getMovieDetails(movie.tmdbId) : null,
    getImdbInfo(movie.tmdbId),
  ]);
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
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-sm text-muted">{movie.releaseYear}</p>
          <ImdbRating info={imdb} movieTitle={title} />
        </div>
        <p className="mt-3 text-sm">
          <span aria-hidden="true">
            <span className="text-muted">Asked:</span>{" "}
            <span className="font-semibold">{asked}</span>
          </span>
          <span className="sr-only">
            Asked in {asked} {asked === 1 ? "quiz" : "quizzes"}
          </span>
        </p>
        <Watchers movieKey={getMovieKey(movie)} />
        <MovieStatus movieKey={getMovieKey(movie)} movieTitle={title} />
      </div>
    </article>
  );
}
