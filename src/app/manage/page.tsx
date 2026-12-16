import type { Metadata } from "next";
import { privatePage } from "@/lib/metadata";
import { notFound, redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { GroupAdmin } from "@/components/groups/GroupAdmin";
import { GameEditor } from "@/components/manage/GameEditor";
import { findUsersByIds } from "@/lib/account-store";
import { getCurrentUser } from "@/lib/auth";
import { getGames } from "@/lib/games";
import { listGroups, listMemberships } from "@/lib/group-store";
import { getAvatarUrl } from "@/lib/users";
import { getTitlesById } from "@/lib/tmdb";

export const metadata: Metadata = privatePage("Manage movies");

export default async function ManagePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/manage");
  }
  if (!user.isAdmin) {
    notFound();
  }
  const games = await getGames();
  const [titles, groups] = await Promise.all([
    getTitlesById(
      games.flatMap((game) => game.movies.flatMap((movie) => movie.tmdbId ?? [])),
    ),
    getAdminGroups(),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Manage movies
        </h1>
        <LogoutButton />
      </div>
      <p className="mt-2 max-w-prose text-muted">
        Changes stay in this browser until you save them. Saving updates the
        site for everyone.
      </p>
      <noscript>
        <p className="mt-8">Turn on JavaScript to edit games.</p>
      </noscript>
      <GameEditor published={games} titles={titles} />
      <GroupAdmin groups={groups} />
    </>
  );
}

/** Admins see usernames too, so they know whom they remove. */
async function getAdminGroups() {
  const [groups, memberships] = await Promise.all([
    listGroups(),
    listMemberships(),
  ]);
  const users = await findUsersByIds(
    memberships.map((membership) => membership.userId),
  );
  const userById = new Map(users.map((user) => [user._id.toHexString(), user]));
  return groups.map((group) => ({
    id: group._id,
    name: group.name,
    members: memberships
      .filter((membership) => membership.groupId === group._id)
      .flatMap((membership) => {
        const user = userById.get(membership.userId.toHexString());
        return user
          ? [
              {
                id: user._id.toHexString(),
                username: user.username,
                displayName: user.displayName,
                avatarUrl: getAvatarUrl(user.avatar),
              },
            ]
          : [];
      }),
  }));
}
