import type { Metadata } from "next";
import { privatePage } from "@/lib/metadata";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { safeNextPath } from "@/lib/users";

export const metadata: Metadata = privatePage("Sign up");

export default async function SignupPage({
  searchParams,
}: PageProps<"/signup">) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) {
    redirect(next);
  }

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Sign up</h1>
      <p className="mt-2 max-w-prose text-muted">
        Create an account to mark the movies you have watched and see your
        statistics. This is a trial app: do not reuse a password from
        elsewhere.
      </p>
      <AuthForm mode="signup" next={next} />
      <p className="mt-6">
        Already have an account?{" "}
        <Link
          href={`/login?${new URLSearchParams({ next })}`}
          className="underline underline-offset-4"
        >
          Log in
        </Link>
      </p>
    </>
  );
}
