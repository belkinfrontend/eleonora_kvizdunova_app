// Browser-side state for the logged-in user and their movie statuses.
// Pages that are the same for everyone (home, games) stay static and load
// this after they open.

import { useSyncExternalStore } from "react";
import { setStatus } from "@/app/games/actions";
import type { Circle } from "@/lib/groups";
import type { MovieStatus, StatusMap } from "@/lib/movie-status";
import type { PublicUser } from "@/lib/users";

export type MeState =
  | { type: "loading" }
  | { type: "guest" }
  | { type: "user"; user: PublicUser }
  | { type: "error" };

export type StatusesState =
  | { type: "idle" }
  | { type: "loading" }
  | { type: "ready"; map: StatusMap }
  | { type: "error" };

export type CircleState =
  | { type: "idle" }
  | { type: "loading" }
  | { type: "ready"; circle: Circle }
  | { type: "error" };

const initialMe: MeState = { type: "loading" };
const initialStatuses: StatusesState = { type: "idle" };
const initialCircle: CircleState = { type: "idle" };

let me: MeState = initialMe;
let statuses: StatusesState = initialStatuses;
let circle: CircleState = initialCircle;
let latestCircleRequest = 0;
let latestRequest = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function useMe(): MeState {
  return useSyncExternalStore(subscribe, () => me, () => initialMe);
}

export function useStatuses(): StatusesState {
  return useSyncExternalStore(
    subscribe,
    () => statuses,
    () => initialStatuses,
  );
}

/** Asks the server who is logged in. Call after logging in or out. */
export async function refreshMe(): Promise<void> {
  const request = ++latestRequest;
  let next: MeState;
  try {
    const response = await fetch("/api/me", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const body: { user: PublicUser | null } = await response.json();
    next = body.user ? { type: "user", user: body.user } : { type: "guest" };
  } catch {
    next = { type: "error" };
  }
  if (request !== latestRequest) {
    return;
  }
  const sameUser =
    me.type === "user" &&
    next.type === "user" &&
    me.user.username === next.user.username;
  if (!sameUser) {
    statuses = initialStatuses;
    circle = initialCircle;
    latestCircleRequest++;
  }
  me = next;
  emit();
}

export function useCircle(): CircleState {
  return useSyncExternalStore(subscribe, () => circle, () => initialCircle);
}

/** Loads the user's groups and who in them watched what, once. */
export async function loadCircle(): Promise<void> {
  if (me.type !== "user" || circle.type !== "idle") {
    return;
  }
  const request = ++latestCircleRequest;
  circle = { type: "loading" };
  emit();
  let next: CircleState;
  try {
    const response = await fetch("/api/me/groups", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const body: { circle: Circle } = await response.json();
    next = { type: "ready", circle: body.circle };
  } catch {
    next = { type: "error" };
  }
  if (request === latestCircleRequest) {
    circle = next;
    emit();
  }
}

/** Forgets the groups so the next page loads them again, after joining or leaving. */
export function refreshCircle(): void {
  latestCircleRequest++;
  circle = initialCircle;
  emit();
}

/** Loads the statuses once the user is known. */
export async function loadStatuses(): Promise<void> {
  if (me.type !== "user" || statuses.type !== "idle") {
    return;
  }
  statuses = { type: "loading" };
  emit();
  try {
    const response = await fetch("/api/me/statuses", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const body: { statuses: StatusMap } = await response.json();
    statuses = { type: "ready", map: body.statuses };
  } catch {
    statuses = { type: "error" };
  }
  emit();
}

/** Shows the change at once and undoes it if saving fails. */
export async function changeStatus(
  movieKey: string,
  status: MovieStatus | null,
): Promise<"saved" | "loggedOut" | "failed"> {
  if (statuses.type !== "ready") {
    return "failed";
  }
  const previous = statuses.map[movieKey] ?? null;
  updateStatus(movieKey, status);

  const result = await setStatus(movieKey, status).catch(() => null);
  if (result?.type === "saved") {
    return "saved";
  }
  if (statuses.type === "ready" && (statuses.map[movieKey] ?? null) === status) {
    updateStatus(movieKey, previous);
  }
  if (result?.type === "loggedOut") {
    await refreshMe();
    return "loggedOut";
  }
  return "failed";
}

function updateStatus(movieKey: string, status: MovieStatus | null) {
  if (statuses.type !== "ready") {
    return;
  }
  const map = { ...statuses.map };
  if (status === null) {
    delete map[movieKey];
  } else {
    map[movieKey] = status;
  }
  statuses = { type: "ready", map };
  emit();
}
