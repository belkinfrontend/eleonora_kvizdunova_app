"use client";

import { useRef, useState, type SyntheticEvent } from "react";
import { field, panel, primaryButton } from "@/components/manage/styles";
import { validateNewGame, type NewGameError } from "@/lib/game-draft";

interface NewGameFormProps {
  onCreate: (title: string, date: string) => void;
}

export function NewGameForm({ onCreate }: NewGameFormProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState<NewGameError | null>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault();
    const nextError = validateNewGame(title, date);
    setError(nextError);
    if (nextError) {
      (nextError.field === "title" ? titleRef : dateRef).current?.focus();
      return;
    }
    setTitle("");
    setDate("");
    if (detailsRef.current) {
      detailsRef.current.open = false;
    }
    onCreate(title, date);
  }

  const titleError = error?.field === "title" ? error.message : null;
  const dateError = error?.field === "date" ? error.message : null;

  return (
    <details ref={detailsRef} className={panel}>
      <summary className="cursor-pointer py-2.5 font-semibold">
        Create a new game
      </summary>
      <form noValidate onSubmit={handleSubmit} className="mt-3 space-y-4">
        <div>
          <label htmlFor="new-game-title">Title (required)</label>
          <input
            ref={titleRef}
            id="new-game-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            autoComplete="off"
            required
            aria-invalid={titleError !== null}
            aria-describedby={titleError ? "new-game-title-error" : undefined}
            className={field}
          />
          {titleError ? (
            <p id="new-game-title-error" className="mt-1 text-accent">
              {titleError}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="new-game-date">Date (required)</label>
          <input
            ref={dateRef}
            id="new-game-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
            aria-invalid={dateError !== null}
            aria-describedby={dateError ? "new-game-date-error" : undefined}
            className={field}
          />
          {dateError ? (
            <p id="new-game-date-error" className="mt-1 text-accent">
              {dateError}
            </p>
          ) : null}
        </div>
        <button type="submit" className={primaryButton}>
          Create game
        </button>
      </form>
    </details>
  );
}
