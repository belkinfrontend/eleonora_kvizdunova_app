"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useMe, useStatuses } from "@/lib/client-session";

const OnlyUnwatchedContext = createContext(false);

/** True while the list shows only movies the user has not watched. */
export function useOnlyUnwatched(): boolean {
  return useContext(OnlyUnwatchedContext);
}

export const FILTER_ID = "only-unwatched";

interface FilterableMovieListProps {
  /** One movie key per card, in the same order. */
  movieKeys: string[];
  cards: ReactNode[];
}

export function FilterableMovieList({
  movieKeys,
  cards,
}: FilterableMovieListProps) {
  const me = useMe();
  const statuses = useStatuses();
  const [checked, setChecked] = useState(false);

  // The filter needs the user's statuses; guests see every movie.
  const ready = me.type === "user" && statuses.type === "ready";
  const onlyUnwatched = ready && checked;
  const isWatched = (key: string) =>
    statuses.type === "ready" && statuses.map[key] === "watched";
  const shown = movieKeys.filter((key) => !isWatched(key)).length;

  return (
    <OnlyUnwatchedContext value={onlyUnwatched}>
      {ready ? (
        <div className="mb-4">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-3">
            <input
              id={FILTER_ID}
              type="checkbox"
              checked={checked}
              onChange={(event) => setChecked(event.target.checked)}
              className="size-5 accent-accent"
            />
            Show only unwatched
          </label>
          <p role="status" className="text-sm text-muted">
            {onlyUnwatched
              ? shown === 0
                ? "You have watched every movie in this quiz."
                : `Showing ${shown} of ${movieKeys.length} movies.`
              : ""}
          </p>
        </div>
      ) : null}
      <ul
        role="list"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4"
      >
        {cards.map((card, index) => (
          <li
            key={`${movieKeys[index]}-${index}`}
            hidden={onlyUnwatched && isWatched(movieKeys[index])}
          >
            {card}
          </li>
        ))}
      </ul>
    </OnlyUnwatchedContext>
  );
}
