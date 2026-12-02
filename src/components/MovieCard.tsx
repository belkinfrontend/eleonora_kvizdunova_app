import { MoviePoster } from "@/components/MoviePoster";
import { MovieTitle } from "@/components/MovieTitle";
import { getMovieDetails } from "@/lib/tmdb";
import type { Movie } from "@/types";

const STATUSES = ["Watched", "Want to Watch", "Not Interested"];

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
        {/* Read-only for now: plain text, not controls. */}
        <ul
          role="list"
          aria-label="Watching status"
          className="mt-auto space-y-1 pt-4 text-sm text-muted"
        >
          {STATUSES.map((status) => (
            <li key={status} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full border border-current"
              />
              <span>
                {status}
                <span className="sr-only">: not set</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
