"use client";

import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { MoviePoster } from "@/components/MoviePoster";
import { MovieTitle } from "@/components/MovieTitle";
import {
  field,
  panel,
  primaryButton,
  secondaryButton,
} from "@/components/manage/styles";
import type { Movie, MovieSearchResult } from "@/types";

type SearchStatus =
  | { type: "idle" }
  | { type: "loading" }
  | { type: "error"; message: string; invalidQuery: boolean }
  | { type: "done"; query: string; results: MovieSearchResult[] };

interface MovieSearchProps {
  findAdded: (result: MovieSearchResult) => Movie | undefined;
  onAdd: (result: MovieSearchResult) => void;
  onRemove: (movie: Movie) => void;
}

export function MovieSearch({ findAdded, onAdd, onRemove }: MovieSearchProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SearchStatus>({ type: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  async function handleSubmit(event: SyntheticEvent) {
    event.preventDefault();

    // A new search replaces the one in flight.
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    setStatus({ type: "loading" });

    const nextStatus = await search(query.trim(), request.signal);
    if (request.signal.aborted) {
      return;
    }
    setStatus(nextStatus);
    if (nextStatus.type === "error") {
      inputRef.current?.focus();
    }
  }

  const error = status.type === "error" ? status : null;

  return (
    <section aria-labelledby="search-heading" className={panel}>
      <h2 id="search-heading" className="text-2xl font-semibold">
        Find movies
      </h2>
      <form role="search" noValidate onSubmit={handleSubmit} className="mt-4">
        <label htmlFor="movie-query">Movie title</label>
        <div className="flex flex-wrap items-end gap-2">
          <input
            ref={inputRef}
            id="movie-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            aria-invalid={error?.invalidQuery ?? false}
            aria-describedby={error ? "movie-query-error" : undefined}
            className={`${field} min-w-0 flex-1 basis-48`}
          />
          <button type="submit" className={primaryButton}>
            Search
          </button>
        </div>
        {error ? (
          <p
            id="movie-query-error"
            role="alert"
            className="mt-2 text-accent"
          >
            {error.message}
          </p>
        ) : null}
      </form>
      <p role="status" className="mt-4 text-muted">
        {describeStatus(status)}
      </p>
      {status.type === "done" && status.results.length > 0 ? (
        <ul
          role="list"
          aria-label="Search results"
          className="mt-2 divide-y divide-line"
        >
          {status.results.map((result) => (
            <SearchResult
              key={result.tmdbId}
              result={result}
              added={findAdded(result)}
              onAdd={onAdd}
              onRemove={onRemove}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

interface SearchResultProps {
  result: MovieSearchResult;
  added: Movie | undefined;
  onAdd: (result: MovieSearchResult) => void;
  onRemove: (movie: Movie) => void;
}

function SearchResult({ result, added, onAdd, onRemove }: SearchResultProps) {
  return (
    <li className="flex items-center gap-4 py-3">
      <div className="w-12 shrink-0 overflow-hidden rounded">
        <MoviePoster src={result.posterUrl} alt="" sizes="48px" thumbnail />
      </div>
      <div className="min-w-0 flex-1">
        <MovieTitle titles={result} fallback={result.title} />
        <p className="text-sm text-muted">
          {result.releaseYear}
          {added ? ", in this game" : ""}
        </p>
      </div>
      {/* One button that changes its action, so it keeps keyboard focus. */}
      <button
        type="button"
        onClick={() => (added ? onRemove(added) : onAdd(result))}
        className={added ? secondaryButton : primaryButton}
      >
        {added ? "Remove" : "Add"}
        <span className="sr-only">
          {" "}
          {result.title} ({result.releaseYear})
        </span>
      </button>
    </li>
  );
}

async function search(
  query: string,
  signal: AbortSignal,
): Promise<SearchStatus> {
  try {
    const params = new URLSearchParams({ q: query });
    const response = await fetch(`/api/movies/search?${params}`, { signal });
    const body = await response.json();
    return response.ok
      ? { type: "done", query, results: body.results }
      : {
          type: "error",
          message: body.error,
          invalidQuery: response.status === 400,
        };
  } catch {
    return {
      type: "error",
      message: "Could not reach the server. Check your connection.",
      invalidQuery: false,
    };
  }
}

function describeStatus(status: SearchStatus): string {
  switch (status.type) {
    case "idle":
    case "error":
      return "";
    case "loading":
      return "Searching…";
    case "done": {
      const { length } = status.results;
      if (length === 0) {
        return `No movies found for “${status.query}”.`;
      }
      return `${length} ${length === 1 ? "result" : "results"} for “${status.query}”.`;
    }
  }
}
