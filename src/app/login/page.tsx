import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { hasSession } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await hasSession()) {
    redirect("/manage");
  }

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Log in</h1>
      <p className="mt-2 max-w-prose text-muted">
        Enter the team password to manage movies.
      </p>
      <LoginForm />
    </>
  );
}
