"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { toggleBooking } from "@/app/groups/actions";
import { Avatar } from "@/components/Avatar";
import { toggleBooker, type Person } from "@/lib/groups";

interface BookingButtonProps {
  groupId: string;
  movieKey: string;
  movieTitle: string;
  /** Who booked the movie, you first. */
  bookers: Person[];
  you: Person;
}

const MESSAGES: Record<string, string> = {
  loggedOut: "You are logged out. Log in again.",
  notMember: "Only members of this group can book movies.",
  watched: "Someone here has already watched this movie.",
};

/** "Чур я дивлюсь!" — books the movie for you, or cancels on a second press. */
export function BookingButton({
  groupId,
  movieKey,
  movieTitle,
  bookers,
  you,
}: BookingButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [shown, toggleShown] = useOptimistic(bookers, (current) =>
    toggleBooker(current, you),
  );
  const [error, setError] = useState<string | null>(null);
  const booked = shown.some((person) => person.isYou);

  function handleClick() {
    if (pending) {
      return;
    }
    setError(null);
    startTransition(async () => {
      toggleShown(null);
      const result = await toggleBooking(groupId, movieKey).catch(() => null);
      if (result?.type !== "saved") {
        setError(MESSAGES[result?.type ?? ""] ?? "Not saved. Try again.");
      }
      // Shows the saved bookings, or drops the instant change after an error.
      router.refresh();
    });
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={handleClick}
          aria-pressed={booked}
          aria-disabled={pending}
          className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-md border px-4 text-sm font-medium transition-colors ${
            booked
              ? "border-accent bg-accent text-surface hover:opacity-90"
              : "border-control bg-surface hover:border-accent"
          }`}
        >
          <span lang="uk">Чур я дивлюсь!</span>
          <span className="sr-only">
            : <span lang="ru">{movieTitle}</span>
          </span>
        </button>
        {shown.length > 0 ? (
          <ul
            role="list"
            aria-label={`Watching ${movieTitle}`}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
          >
            {shown.map((person) => (
              <li key={person.id} className="flex min-w-0 items-center gap-1.5">
                <Avatar src={person.avatarUrl} size={24} />
                <span className="min-w-0 wrap-break-word">
                  {person.isYou ? "You" : person.displayName}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <p role="status" className="mt-1 text-sm text-accent">
        {error ?? ""}
      </p>
    </div>
  );
}
