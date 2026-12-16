import type { ObjectId } from "mongodb";
import { findUsersByIds, listWatchedBy } from "@/lib/account-store";
import type { CurrentUser } from "@/lib/auth";
import { listGroupIdsOf, listGroups, listMemberships } from "@/lib/group-store";
import type { Circle, Person } from "@/lib/groups";
import { getMovieKey } from "@/lib/movie-status";
import { getAvatarUrl } from "@/lib/users";
import type { Game } from "@/types";

/**
 * The user's groups, their members and what those members watched. Only
 * names and avatars leave the server; IDs are replaced by short labels.
 */
export async function getCircle(user: CurrentUser, games: Game[]): Promise<Circle> {
  const groupIds = await listGroupIdsOf(user.id);
  if (groupIds.length === 0) {
    return { groups: [], people: {}, watched: {} };
  }
  const [groups, memberships] = await Promise.all([
    listGroups(),
    listMemberships(groupIds),
  ]);
  const { people, labelOf } = await describeMembers(
    memberships.map((membership) => membership.userId),
    user.id,
  );

  const movieKeys = new Set(games.flatMap((game) => game.movies.map(getMovieKey)));
  const watched: Circle["watched"] = {};
  const others = memberships
    .map((membership) => membership.userId)
    .filter((id) => !id.equals(user.id));
  for (const { userId, movieKey } of await listWatchedBy(others)) {
    const label = labelOf(userId);
    if (label && movieKeys.has(movieKey)) {
      const list = (watched[movieKey] ??= []);
      if (!list.includes(label)) {
        list.push(label);
      }
    }
  }

  return {
    groups: groups
      .filter((group) => groupIds.includes(group._id))
      .map((group) => ({
        id: group._id,
        name: group.name,
        memberIds: memberships
          .filter((membership) => membership.groupId === group._id)
          .map((membership) => labelOf(membership.userId))
          .filter((label) => label !== null),
      })),
    people,
    watched,
  };
}

/** Names and avatars of the given users, under short labels. */
export async function describeMembers(
  userIds: ObjectId[],
  me: ObjectId | null,
): Promise<{
  people: Record<string, Person>;
  labelOf: (id: ObjectId) => string | null;
}> {
  const unique = [...new Map(userIds.map((id) => [id.toHexString(), id])).values()];
  const users = await findUsersByIds(unique);
  const labels = new Map<string, string>();
  const people: Record<string, Person> = {};
  users.forEach((member, index) => {
    const label = `p${index}`;
    labels.set(member._id.toHexString(), label);
    people[label] = {
      id: label,
      displayName: member.displayName,
      avatarUrl: getAvatarUrl(member.avatar),
      isYou: me !== null && member._id.equals(me),
    };
  });
  return {
    people,
    labelOf: (id) => labels.get(id.toHexString()) ?? null,
  };
}
