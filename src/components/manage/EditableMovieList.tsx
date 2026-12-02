"use client";

import type { RefObject } from "react";
import { panel, secondaryButton } from "@/components/manage/styles";
import { formatMovieCount } from "@/lib/format";
import type { Game, Movie, MovieTitles } from "@/types";

interface EditableMovieListProps {
  game: Game;
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** TMDB titles, or null to show the stored title. */
  getTitles: (movie: Movie) => MovieTitles | null;
  onRemove: (movie: Movie) => void;
}

export function EditableMovieList({
  game,
  headingRef,
  getTitles,
  onRemove,
}: EditableMovieListProps) {
  return (
    <section aria-labelledby="game-heading" className={panel}>
      <h2
        ref={headingRef}
        id="game-heading"
        tabIndex={-1}
        className="text-2xl font-semibold wrap-break-word"
      >
        {game.title}
      </h2>
      <p className="text-muted">{formatMovieCount(game.movies.length)}</p>
      {game.movies.length === 0 ? (
        <p className="mt-4">No movies yet. Search to add the first one.</p>
      ) : (
        <ul role="list" className="mt-4 divide-y divide-line">
          {game.movies.map((movie) => {
            const titles = getTitles(movie);
            const title = titles?.title ?? movie.title;
            return (
              <li
                key={movie.id}
                className="flex items-center justify-between gap-4 py-2"
              >
                <span className="min-w-0 wrap-break-word">
                  <span lang={titles ? "ru" : undefined}>{title}</span>{" "}
                  <span className="text-muted">({movie.releaseYear})</span>
                  {titles?.originalTitle ? (
                    <span
                      lang={titles.originalLanguage ?? undefined}
                      className="block text-sm text-muted"
                    >
                      {" "}
                      ({titles.originalTitle})
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(movie)}
                  className={secondaryButton}
                >
                  Remove
                  <span className="sr-only">
                    {" "}
                    {title} ({movie.releaseYear})
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
