import Image from "next/image";
import { getPosterUrl } from "@/lib/tmdb";
import type { Movie } from "@/types";

const STATUSES = ["Watched", "Want to Watch", "Not Interested"];

export async function MovieCard({ movie }: { movie: Movie }) {
  const poster =
    movie.poster ?? (movie.tmdbId ? await getPosterUrl(movie.tmdbId) : null);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface">
      <div className="relative aspect-2/3 bg-placeholder">
        {poster ? (
          <Image
            src={poster}
            alt={`Poster for ${movie.title}`}
            fill
            sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw"
            className="object-cover"
          />
        ) : (
          <PosterPlaceholder />
        )}
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="font-semibold wrap-break-word">{movie.title}</h3>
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

function PosterPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="size-10"
      >
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7.5 4v16M16.5 4v16M3 9.3h4.5M3 14.7h4.5M16.5 9.3H21M16.5 14.7H21" />
      </svg>
      No poster
    </div>
  );
}
