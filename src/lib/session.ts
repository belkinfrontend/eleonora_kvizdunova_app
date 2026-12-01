import { cookies } from "next/headers";
import {
  createToken,
  isCorrectPassword,
  isValidToken,
  readSessionConfig,
  SESSION_SECONDS,
} from "@/lib/session-token";

const COOKIE = "cinemaquiz_session";

export function isLoginConfigured(): boolean {
  return readSessionConfig(process.env) !== null;
}

/** False if the password is wrong or login is not configured. */
export async function createSession(password: string): Promise<boolean> {
  const config = readSessionConfig(process.env);
  if (!config || !isCorrectPassword(password, config)) {
    return false;
  }
  const store = await cookies();
  store.set(COOKIE, createToken(Date.now(), config), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return true;
}

export async function hasSession(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  const config = readSessionConfig(process.env);
  return Boolean(token && config && isValidToken(token, Date.now(), config));
}

export async function deleteSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}
