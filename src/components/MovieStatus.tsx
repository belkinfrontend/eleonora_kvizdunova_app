"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  changeStatus,
  loadStatuses,
  useMe,
  useStatuses,
} from "@/lib/client-session";
import { MOVIE_STATUSES, type MovieStatus as Status } from "@/lib/movie-status";

const option =
  "flex min-h-8 w-full items-center gap-2 rounded text-left text-sm";

interface MovieStatusProps {
  movieKey: string;
  /** For screen readers: which movie the controls belong to. */
  movieTitle: string;
}

/** Watched / Want to Watch / Not Interested, one at a time. */
export function MovieStatus({ movieKey, movieTitle }: MovieStatusProps) {
  const me = useMe();
  const statuses = useStatuses();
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
      <ul role="list" className="mt-auto space-y-1 pt-4">
        {MOVIE_STATUSES.map(({ value, label }) => (
          <li key={value}>
            <Link href={href} className={`${option} text-muted hover:text-foreground`}>
              <Dot checked={false} />
              {label}
              <span className="sr-only">: sign up to mark {movieTitle}</span>
            </Link>
          </li>
        ))}
      </ul>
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
    return <div aria-hidden="true" className="mt-auto h-[6.5rem] pt-4" />;
  }

  const current = statuses.map[movieKey] ?? null;

  async function handleClick(value: Status) {
    setError(null);
    const result = await changeStatus(
      movieKey,
      value === current ? null : value,
    );
    if (result === "loggedOut") {
      setError("You are logged out. Log in again to mark movies.");
    } else if (result === "failed") {
      setError("Not saved. Try again.");
    }
  }

  return (
    <div className="mt-auto pt-4">
      <div role="group" aria-label={`Status of ${movieTitle}`} className="space-y-1">
        {MOVIE_STATUSES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={current === value}
            onClick={() => handleClick(value)}
            className={`${option} ${current === value ? "font-semibold" : "text-muted hover:text-foreground"}`}
          >
            <Dot checked={current === value} />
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

function Dot({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`size-3 shrink-0 rounded-full border-2 ${checked ? "border-accent bg-accent" : "border-current"}`}
    />
  );
}
