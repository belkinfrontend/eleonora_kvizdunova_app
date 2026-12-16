"use client";

import { Avatar } from "@/components/Avatar";
import { useCircle, useStatuses } from "@/lib/client-session";
import { getWatchers } from "@/lib/groups";

const MAX_SHOWN = 5;

/** Who from the user's groups has watched the movie. */
export function Watchers({ movieKey }: { movieKey: string }) {
  const circleState = useCircle();
  const statuses = useStatuses();
  if (circleState.type !== "ready" || circleState.circle.groups.length === 0) {
    return null;
  }
  const watchers = getWatchers(
    circleState.circle,
    movieKey,
    statuses.type === "ready" ? statuses.map : {},
  );
  if (watchers.length === 0) {
    return null;
  }
  const shown = watchers.slice(0, MAX_SHOWN);
  const more = watchers.length - shown.length;

  return (
    <div className="mt-2 text-xs">
      <p className="text-muted">Watched by</p>
      <ul role="list" className="mt-1.5 space-y-1.5">
        {shown.map((person) => (
          <li key={person.id} className="flex min-w-0 items-center gap-1.5">
            <Avatar src={person.avatarUrl} size={20} />
            <span
              className="min-w-0 truncate"
              title={person.isYou ? undefined : person.displayName}
            >
              {person.isYou ? "You" : person.displayName}
            </span>
          </li>
        ))}
        {more > 0 ? <li className="text-muted">and {more} more</li> : null}
      </ul>
    </div>
  );
}
