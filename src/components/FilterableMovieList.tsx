"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { isUnwatchedByGroup } from "@/lib/groups";
import {
  loadCircle,
  useCircle,
  useMe,
  useStatuses,
} from "@/lib/client-session";

const HidesWatchedContext = createContext(false);

/**
 * True while marking a movie watched hides it: the list shows only movies
 * you, or nobody in a group of yours, have watched.
 */
export function useOnlyUnwatched(): boolean {
  return useContext(HidesWatchedContext);
}

export const FILTER_ID = "movie-filter";

interface FilterableMovieListProps {
  /** One movie key per card, in the same order. */
  movieKeys: string[];
  cards: ReactNode[];
}

/** "all", "mine", or "group:<id>". */
type Filter = string;

export function FilterableMovieList({
  movieKeys,
  cards,
}: FilterableMovieListProps) {
  const me = useMe();
  const statuses = useStatuses();
  const circleState = useCircle();
  const [chosen, setChosen] = useState<Filter>("all");

  useEffect(() => {
    if (me.type === "user") {
      void loadCircle();
    }
  }, [me, circleState.type]);

  // The filter needs the user's statuses; guests see every movie.
  const ready = me.type === "user" && statuses.type === "ready";
  const myStatuses = statuses.type === "ready" ? statuses.map : {};
  const groups =
    circleState.type === "ready" ? circleState.circle.groups : [];
  const groupId = chosen.startsWith("group:") ? chosen.slice(6) : null;
  const group = groups.find((candidate) => candidate.id === groupId) ?? null;
  // A group the user has left falls back to all movies.
  const filter: Filter = !ready || (groupId && !group) ? "all" : chosen;

  const isShown = (key: string) => {
    if (filter === "mine") {
      return myStatuses[key] !== "watched";
    }
    if (group && circleState.type === "ready") {
      return isUnwatchedByGroup(circleState.circle, group.id, key, myStatuses);
    }
    return true;
  };
  const shown = movieKeys.filter(isShown).length;
  const summary =
    filter === "all"
      ? ""
      : shown === 0
        ? filter === "mine"
          ? "You have watched every movie in this quiz."
          : `Someone in ${group?.name} has watched every movie in this quiz.`
        : `Showing ${shown} of ${movieKeys.length} movies.`;

  return (
    <HidesWatchedContext value={filter !== "all"}>
      {ready ? (
        <div className="mb-4">
          <label htmlFor={FILTER_ID} className="font-semibold">
            Show
          </label>
          <select
            id={FILTER_ID}
            value={filter}
            onChange={(event) => setChosen(event.target.value)}
            className="mt-1 block min-h-11 w-full max-w-md rounded-md border border-control bg-surface px-3 py-2 text-foreground"
          >
            <option value="all">All movies</option>
            <option value="mine">Not watched by me</option>
            {groups.map((candidate) => (
              <option key={candidate.id} value={`group:${candidate.id}`}>
                Nobody in “{candidate.name}” has watched
              </option>
            ))}
          </select>
          <p role="status" className="mt-1 text-sm text-muted">
            {summary}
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
            hidden={!isShown(movieKeys[index])}
          >
            {card}
          </li>
        ))}
      </ul>
    </HidesWatchedContext>
  );
}
