"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { FILTER_ID, useOnlyUnwatched } from "@/components/FilterableMovieList";
import {
  changeStatus,
  loadStatuses,
  useMe,
  useStatuses,
} from "@/lib/client-session";

const OPTIONS = [
  { watched: true, label: "Watched" },
  { watched: false, label: "Not watched" },
] as const;

const button =
  "inline-flex min-h-9 flex-auto items-center justify-center whitespace-nowrap rounded-md border px-3 text-sm font-medium transition-colors";
// Watched stands out; Not watched, the usual state, stays quiet.
const pressedWatched = "border-accent bg-accent text-surface";
const pressedNotWatched = "border-control bg-placeholder";
const unpressed = "border-control bg-surface hover:border-accent";

interface MovieStatusProps {
  movieKey: string;
  /** For screen readers: which movie the buttons belong to. */
  movieTitle: string;
}

/** Two buttons: Watched and Not watched. */
export function MovieStatus({ movieKey, movieTitle }: MovieStatusProps) {
  const me = useMe();
  const statuses = useStatuses();
  const onlyUnwatched = useOnlyUnwatched();
  const router = useRouter();
  const pathname = usePathname();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (me.type === "user") {
      void loadStatuses();
    }
  }, [me]);

  if (me.type === "guest") {
    const href = `/signup?${new URLSearchParams({ next: pathname })}`;
    return (
      <div role="group" aria-label={`Status of ${movieTitle}`} className="mt-auto flex flex-wrap gap-2 pt-4">
        {OPTIONS.map(({ label }) => (
          <button
            key={label}
            type="button"
            onClick={() => router.push(href)}
            className={`${button} ${unpressed}`}
          >
            {label}
            <span className="sr-only">: sign up to mark movies</span>
          </button>
        ))}
      </div>
    );
  }

  if (me.type === "error" || statuses.type === "error") {
    return (
      <p className="mt-auto pt-4 text-sm text-muted">
        Statuses are unavailable right now.
      </p>
    );
  }

  if (statuses.type !== "ready") {
    // Keeps the card height while loading, so nothing jumps.
    return <div aria-hidden="true" className="mt-auto h-[3.25rem] pt-4" />;
  }

  const watched = statuses.map[movieKey] === "watched";

  async function handleClick(event: MouseEvent<HTMLButtonElement>, value: boolean) {
    if (value === watched) {
      return;
    }
    setError(null);
    // With the filter on, this card is about to disappear: keep focus nearby.
    if (value && onlyUnwatched) {
      moveFocusFrom(event.currentTarget);
    }
    const result = await changeStatus(movieKey, value ? "watched" : null);
    if (result === "loggedOut") {
      setError("You are logged out. Log in again to mark movies.");
    } else if (result === "failed") {
      setError("Not saved. Try again.");
    }
  }

  return (
    <div className="mt-auto pt-4">
      <div role="group" aria-label={`Status of ${movieTitle}`} className="flex flex-wrap gap-2">
        {OPTIONS.map(({ watched: value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={watched === value}
            onClick={(event) => handleClick(event, value)}
            className={`${button} ${watched !== value ? unpressed : value ? pressedWatched : pressedNotWatched}`}
          >
            {label}
          </button>
        ))}
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-sm text-accent">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Focuses the next visible card's first button, or the filter checkbox. */
function moveFocusFrom(element: HTMLElement) {
  const item = element.closest("li");
  const visible = (node: Element | null) =>
    node instanceof HTMLElement && !node.hidden ? node : null;
  let target: HTMLElement | null = null;
  for (let next = item?.nextElementSibling ?? null; next && !target; next = next.nextElementSibling) {
    target = visible(next);
  }
  for (let previous = item?.previousElementSibling ?? null; previous && !target; previous = previous.previousElementSibling) {
    target = visible(previous);
  }
  const focusable = target?.querySelector("button") ?? document.getElementById(FILTER_ID);
  requestAnimationFrame(() => focusable?.focus());
}
