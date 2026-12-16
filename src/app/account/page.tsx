import type { Metadata } from "next";
import { privatePage } from "@/lib/metadata";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { PasswordForm } from "@/components/account/PasswordForm";
import { ProfileForm } from "@/components/account/ProfileForm";
import { Stats } from "@/components/account/Stats";
import { listStatuses } from "@/lib/account-store";
import { getCurrentUser } from "@/lib/auth";
import { getGames } from "@/lib/games";
import { computeStats } from "@/lib/movie-status";

export const metadata: Metadata = privatePage("Your account");

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/account");
  }
  const [games, statuses] = await Promise.all([
    getGames(),
    listStatuses(user.id),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Your account
          </h1>
          <p className="mt-2 text-muted">Username: {user.username}</p>
        </div>
        <LogoutButton />
      </div>
      <div className="mt-8 space-y-8">
        <Stats stats={computeStats(games, statuses)} />
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <ProfileForm displayName={user.displayName} avatar={user.avatar} />
          <PasswordForm />
        </div>
      </div>
    </>
  );
}
