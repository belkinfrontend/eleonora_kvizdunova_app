"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { listWatchedBy } from "@/lib/account-store";
import { getCurrentUser } from "@/lib/auth";
import { listGames } from "@/lib/game-store";
import {
  addMember,
  deleteMemberBookings,
  findGroup,
  insertGroup,
  listMemberships,
  removeMember as deleteMember,
  toggleBooking as saveBookingToggle,
} from "@/lib/group-store";
import { isGroupId, normalizeGroupInput, validateGroup } from "@/lib/groups";
import { getMovieKey } from "@/lib/movie-status";

export type GroupResult = {
  type: "saved" | "loggedOut" | "forbidden" | "invalid" | "unavailable";
};

export async function joinGroup(groupId: unknown): Promise<GroupResult> {
  return changeMembership(groupId, true);
}

export async function leaveGroup(groupId: unknown): Promise<GroupResult> {
  return changeMembership(groupId, false);
}

async function changeMembership(
  groupId: unknown,
  join: boolean,
): Promise<GroupResult> {
  if (!isGroupId(groupId)) {
    return { type: "invalid" };
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { type: "loggedOut" };
    }
    if (!(await findGroup(groupId))) {
      return { type: "invalid" };
    }
    if (join) {
      await addMember(groupId, user.id);
    } else {
      await deleteMember(groupId, user.id);
      await deleteMemberBookings(groupId, user.id);
    }
  } catch (error) {
    logError(join ? "Joining a group" : "Leaving a group", error);
    return { type: "unavailable" };
  }
  revalidateGroup(groupId);
  return { type: "saved" };
}

/** Admins only. */
export async function removeMember(
  groupId: unknown,
  memberId: unknown,
): Promise<GroupResult> {
  if (
    !isGroupId(groupId) ||
    typeof memberId !== "string" ||
    !/^[a-f0-9]{24}$/.test(memberId)
  ) {
    return { type: "invalid" };
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { type: "loggedOut" };
    }
    if (!user.isAdmin) {
      return { type: "forbidden" };
    }
    await deleteMember(groupId, new ObjectId(memberId));
    await deleteMemberBookings(groupId, new ObjectId(memberId));
  } catch (error) {
    logError("Removing a member", error);
    return { type: "unavailable" };
  }
  revalidateGroup(groupId);
  return { type: "saved" };
}

export type BookingResult =
  | { type: "saved"; booked: boolean }
  | { type: "loggedOut" | "notMember" | "watched" | "invalid" | "unavailable" };

/** "Чур я дивлюсь!": books a movie nobody in the group has watched, or cancels. */
export async function toggleBooking(
  groupId: unknown,
  movieKey: unknown,
): Promise<BookingResult> {
  if (
    !isGroupId(groupId) ||
    typeof movieKey !== "string" ||
    movieKey.length > 100
  ) {
    return { type: "invalid" };
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { type: "loggedOut" };
    }
    const memberships = await listMemberships([groupId]);
    const memberIds = memberships.map((membership) => membership.userId);
    if (!memberIds.some((id) => id.equals(user.id))) {
      return { type: "notMember" };
    }
    const games = await listGames();
    const exists = games.some((game) =>
      game.movies.some((movie) => getMovieKey(movie) === movieKey),
    );
    if (!exists) {
      return { type: "invalid" };
    }
    const watched = await listWatchedBy(memberIds);
    if (watched.some((status) => status.movieKey === movieKey)) {
      return { type: "watched" };
    }
    const booked = await saveBookingToggle(groupId, user.id, movieKey);
    revalidatePath(`/groups/${groupId}`);
    return { type: "saved", booked };
  } catch (error) {
    logError("Booking a movie", error);
    return { type: "unavailable" };
  }
}

export interface CreateGroupState {
  errors: Record<string, string>;
  /** The new group, so the form can announce and link to it. */
  created: { id: string; name: string } | null;
}

/** Admins only. */
export async function createGroup(
  _previous: CreateGroupState,
  formData: FormData,
): Promise<CreateGroupState> {
  const input = normalizeGroupInput(
    readText(formData, "name"),
    readText(formData, "description"),
  );
  const errors = validateGroup(input);
  if (Object.keys(errors).length > 0) {
    return { errors, created: null };
  }
  try {
    const user = await getCurrentUser();
    if (!user?.isAdmin) {
      return {
        errors: { form: user ? "Your account cannot create groups." : "You are logged out." },
        created: null,
      };
    }
    const group = await insertGroup(input);
    revalidateGroup(group._id);
    return { errors: {}, created: { id: group._id, name: group.name } };
  } catch (error) {
    logError("Creating a group", error);
    return { errors: { form: "Not saved. Try again later." }, created: null };
  }
}

function revalidateGroup(groupId: string) {
  revalidatePath("/groups");
  revalidatePath(`/groups/${groupId}`);
  revalidatePath("/manage");
}

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, 1000) : "";
}

function logError(action: string, error: unknown) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`${action} failed: ${reason}`);
}
