import { formatRating, imdbTitleUrl } from "@/lib/imdb-rating";
import type { ImdbInfo } from "@/lib/imdb";

/** A small IMDb badge with the rating, linking to the movie on IMDb. */
export function ImdbRating({
  info,
  movieTitle,
}: {
  info: ImdbInfo | null;
  movieTitle: string;
}) {
  if (!info) {
    return null;
  }
  const rating = info.rating === null ? null : formatRating(info.rating);
  return (
    <a
      href={imdbTitleUrl(info.imdbId)}
      className="inline-flex min-h-6 items-center gap-1.5 rounded text-sm text-foreground underline-offset-4 hover:underline"
    >
      <span
        aria-hidden="true"
        className="rounded-sm bg-[#f5c518] px-1 text-xs font-black leading-5 tracking-tight text-black"
      >
        IMDb
      </span>
      {rating ? (
        <>
          <span aria-hidden="true" className="font-semibold">
            {rating}
          </span>
          <span className="sr-only">
            <span lang="ru">{movieTitle}</span> on IMDb, rated {rating} out
            of 10
          </span>
        </>
      ) : (
        <span className="sr-only">
          <span lang="ru">{movieTitle}</span> on IMDb
        </span>
      )}
    </a>
  );
}
