"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { saveGame, type SaveResult } from "@/app/manage/actions";
import {
  panel,
  primaryButton,
  secondaryButton,
} from "@/components/manage/styles";
import { isNewGame, serializeGame } from "@/lib/game-draft";
import type { Game } from "@/types";

type SaveError =
  | Exclude<SaveResult["type"], "saved" | "conflict">
  | "deleted"
  | "offline";

interface SavePanelProps {
  game: Game;
  changed: boolean;
  conflict: boolean;
  onSaved: (submitted: Game, saved: Game) => void;
  onConflict: (current: Game) => void;
  onExport: (fileName: string) => void;
  onDiscard: () => void;
}

export function SavePanel({
  game,
  changed,
  conflict,
  onSaved,
  onConflict,
  onExport,
  onDiscard,
}: SavePanelProps) {
  const [error, setError] = useState<SaveError | null>(null);
  const [saving, startSaving] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isNew = isNewGame(game);

  function handleSave() {
    if (saving) {
      return;
    }
    startSaving(async () => {
      const result = await saveGame(game).catch(() => null);
      switch (result?.type) {
        case "saved":
          setError(null);
          keepFocus();
          onSaved(game, result.game);
          break;
        case "conflict":
          setError(result.current ? null : "deleted");
          if (result.current) {
            keepFocus();
            onConflict(result.current);
          }
          break;
        default:
          setError(result ? result.type : "offline");
      }
    });
  }

  /** The Save button is about to disappear; do not lose its focus. */
  function keepFocus() {
    if (document.activeElement === saveRef.current) {
      headingRef.current?.focus();
    }
  }

  function handleExport() {
    const fileName = `${game.id}.json`;
    downloadJson(fileName, serializeGame(game));
    onExport(fileName);
  }

  function handleDiscard() {
    dialogRef.current?.close();
    setError(null);
    onDiscard();
  }

  return (
    <section aria-labelledby="save-heading" className={panel}>
      <h2
        ref={headingRef}
        id="save-heading"
        tabIndex={-1}
        className="text-2xl font-semibold"
      >
        Save
      </h2>
      <p className="mt-2 text-muted">{describeState()}</p>
      <div role="alert">
        {conflict || error ? (
          <div className="mt-4 border-l-4 border-accent pl-4">
            {describeProblem()}
          </div>
        ) : null}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {changed && !conflict ? (
          <button
            ref={saveRef}
            type="button"
            onClick={handleSave}
            // Stays focusable, unlike a disabled button.
            aria-disabled={saving}
            className={`${primaryButton} aria-disabled:cursor-not-allowed aria-disabled:opacity-60`}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        ) : null}
        <button
          type="button"
          onClick={handleExport}
          className={secondaryButton}
        >
          Export JSON
        </button>
        {changed ? (
          <button
            type="button"
            onClick={() => dialogRef.current?.showModal()}
            className={secondaryButton}
          >
            Discard changes
          </button>
        ) : null}
      </div>
      <dialog
        ref={dialogRef}
        aria-labelledby="discard-heading"
        className="m-auto max-w-sm rounded-lg border border-line bg-surface p-6 text-foreground backdrop:bg-black/60"
      >
        <h3 id="discard-heading" className="text-xl font-semibold">
          {isNew ? "Delete this new game?" : "Discard changes?"}
        </h3>
        <p className="mt-2 text-muted">
          {isNew
            ? `${game.title} has not been saved. This cannot be undone.`
            : `${game.title} will go back to the saved version. This cannot be undone.`}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className={secondaryButton}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDiscard}
            className={primaryButton}
          >
            {isNew ? "Delete game" : "Discard changes"}
          </button>
        </div>
      </dialog>
    </section>
  );

  function describeState(): string {
    if (!changed) {
      return "All changes are saved.";
    }
    return isNew
      ? "This game has not been saved yet."
      : "This game has unsaved changes.";
  }

  function describeProblem() {
    if (conflict) {
      return (
        <p>
          Someone else changed this game. Export your version if you want to
          keep it, then discard your changes to get the new one.
        </p>
      );
    }
    switch (error) {
      case "loggedOut":
        return (
          <p>
            You are logged out. Your changes are kept in this browser.{" "}
            <Link
              href="/login?next=/manage"
              className="underline underline-offset-4"
            >
              Log in
            </Link>
          </p>
        );
      case "forbidden":
        return <p>Your account cannot edit games.</p>;
      case "deleted":
        return <p>This game is no longer in the database.</p>;
      case "invalid":
        return <p>This game cannot be saved because its data is not valid.</p>;
      default:
        return <p>Not saved. Check your connection and try again.</p>;
    }
  }
}

function downloadJson(fileName: string, json: string) {
  const url = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // Revoking right away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
