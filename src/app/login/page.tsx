import type { Metadata } from "next";
import { privatePage } from "@/lib/metadata";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { safeNextPath } from "@/lib/users";

export const metadata: Metadata = privatePage("Log in");

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) {
    redirect(next);
  }

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Log in</h1>
      <p className="mt-2 max-w-prose text-muted">
        Log in to mark the movies you have watched.
      </p>
      <AuthForm mode="login" next={next} />
      <p className="mt-6">
        No account yet?{" "}
        <Link
          href={`/signup?${new URLSearchParams({ next })}`}
          className="underline underline-offset-4"
        >
          Sign up
        </Link>
      </p>
    </>
  );
}
