import type { Metadata } from "next";
import Link from "next/link";
import { JoinButton } from "@/components/groups/JoinButton";
import { panel } from "@/components/manage/styles";
import { getCurrentUser } from "@/lib/auth";
import { listGroups, listMemberships } from "@/lib/group-store";
import { publicPage } from "@/lib/metadata";

export const metadata: Metadata = publicPage({
  title: "Groups",
  description:
    "Join a group to see which quiz movies nobody in it has watched yet, and who has seen what.",
  path: "/groups",
});

export default async function GroupsPage() {
  const [user, groups, memberships] = await Promise.all([
    getCurrentUser(),
    listGroups(),
    listMemberships(),
  ]);
  const countOf = (groupId: string) =>
    memberships.filter((membership) => membership.groupId === groupId).length;
  const isMember = (groupId: string) =>
    user !== null &&
    memberships.some(
      (membership) =>
        membership.groupId === groupId && membership.userId.equals(user.id),
    );

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Groups</h1>
      <p className="mt-2 max-w-prose text-muted">
        Join a group to see which quiz movies nobody in it has watched yet, and
        who has seen what.
      </p>
      {user ? null : (
        <p className="mt-4">
          <Link href="/login?next=/groups" className="underline underline-offset-4">
            Log in
          </Link>{" "}
          or{" "}
          <Link href="/signup?next=/groups" className="underline underline-offset-4">
            sign up
          </Link>{" "}
          to join a group.
        </p>
      )}

      {groups.length === 0 ? (
        <p className="mt-8">There are no groups yet.</p>
      ) : (
        <ul role="list" className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6">
          {groups.map((group) => {
            const count = countOf(group._id);
            return (
              <li key={group._id}>
                <article className={`flex h-full flex-col gap-3 ${panel}`}>
                  <h2 className="text-xl font-semibold wrap-break-word">
                    <Link
                      href={`/groups/${group._id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {group.name}
                    </Link>
                  </h2>
                  {group.description ? (
                    <p className="wrap-break-word">{group.description}</p>
                  ) : null}
                  <p className="text-sm text-muted">
                    {count} {count === 1 ? "member" : "members"}
                    {isMember(group._id) ? " · You are a member" : ""}
                  </p>
                  {user ? (
                    <div className="mt-auto">
                      <JoinButton
                        groupId={group._id}
                        groupName={group.name}
                        joined={isMember(group._id)}
                      />
                    </div>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
