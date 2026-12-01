"use server";

import { redirect } from "next/navigation";
import {
  createSession,
  deleteSession,
  isLoginConfigured,
} from "@/lib/session";

/** Returns an error message, or redirects once logged in. */
export async function logIn(
  _previous: string | null,
  formData: FormData,
): Promise<string | null> {
  if (!isLoginConfigured()) {
    return "Login is not set up on this server.";
  }
  const password = formData.get("password");
  if (typeof password !== "string" || !(await createSession(password))) {
    return "Wrong password.";
  }
  redirect("/manage");
}

export async function logOut(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
