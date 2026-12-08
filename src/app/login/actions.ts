"use server";

import { redirect } from "next/navigation";
import { insertUser } from "@/lib/account-store";
import { checkCredentials, endSession, startSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import {
  AVATAR_STYLES,
  createAvatarSeed,
  normalizeUsername,
  safeNextPath,
  validatePassword,
  validateUsername,
} from "@/lib/users";

export type AuthField = "username" | "password" | "confirm" | "form";

export interface AuthState {
  errors: Partial<Record<AuthField, string>>;
  /** Kept so the form does not lose it after an error. */
  username: string;
}

export async function signUp(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = normalizeUsername(readText(formData, "username"));
  const password = readText(formData, "password");
  const errors: AuthState["errors"] = {};

  const usernameError = validateUsername(username);
  const passwordError = validatePassword(password);
  if (usernameError) {
    errors.username = usernameError;
  }
  if (passwordError) {
    errors.password = passwordError;
  } else if (readText(formData, "confirm") !== password) {
    errors.confirm = "The passwords do not match.";
  }
  if (Object.keys(errors).length > 0) {
    return { errors, username };
  }

  try {
    const style =
      AVATAR_STYLES[Math.floor(Math.random() * AVATAR_STYLES.length)].value;
    const user = await insertUser({
      username,
      displayName: username,
      passwordHash: await hashPassword(password),
      avatar: { style, seed: createAvatarSeed() },
    });
    if (user === "taken") {
      return { errors: { username: "This username is taken." }, username };
    }
    await startSession(user._id);
  } catch (error) {
    logError("Sign-up", error);
    return { errors: { form: unavailable }, username };
  }
  redirect(safeNextPath(formData.get("next")));
}

export async function logIn(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = normalizeUsername(readText(formData, "username"));
  const password = readText(formData, "password");

  try {
    const user = await checkCredentials(username, password);
    if (!user) {
      return { errors: { form: "Wrong username or password." }, username };
    }
    await startSession(user._id);
  } catch (error) {
    logError("Login", error);
    return { errors: { form: unavailable }, username };
  }
  redirect(safeNextPath(formData.get("next")));
}

/** The page decides where to go next. */
export async function logOut(): Promise<void> {
  try {
    await endSession();
  } catch (error) {
    logError("Logout", error);
  }
}

const unavailable = "Something went wrong. Try again later.";

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  // Longer than any valid value; stops huge inputs before hashing.
  return typeof value === "string" ? value.slice(0, 200) : "";
}

function logError(action: string, error: unknown) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`${action} failed: ${reason}`);
}
