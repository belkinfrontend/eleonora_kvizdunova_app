import { createHash, randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { cache } from "react";
import {
  deleteSession,
  findSession,
  findUserById,
  findUserByUsername,
  insertSession,
  type UserDocument,
} from "@/lib/account-store";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  getAvatarUrl,
  parseUsernameList,
  type Avatar,
  type PublicUser,
} from "@/lib/users";

const COOKIE = "ek_session";
const SESSION_DAYS = 30;

/** What the app knows about the person who is logged in. */
export interface CurrentUser {
  id: ObjectId;
  username: string;
  displayName: string;
  avatar: Avatar;
  isAdmin: boolean;
  /** Identifies this browser's session, to keep it when others end. */
  sessionId: string;
}

/** The logged-in user, or null. Checked once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) {
    return null;
  }
  const sessionId = hashToken(token);
  const session = await findSession(sessionId);
  const user = session && (await findUserById(session.userId));
  return user && { ...toUser(user), sessionId };
});

export function toPublicUser(user: CurrentUser): PublicUser {
  const { username, displayName, avatar, isAdmin } = user;
  return { username, displayName, avatarUrl: getAvatarUrl(avatar), isAdmin };
}

/** The user if the password is right. Takes as long when the user is unknown. */
export async function checkCredentials(
  username: string,
  password: string,
): Promise<UserDocument | null> {
  const user = await findUserByUsername(username);
  const valid = await verifyPassword(
    password,
    user?.passwordHash ?? (await getDummyHash()),
  );
  return user && valid ? user : null;
}

export async function startSession(userId: ObjectId): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await insertSession({ _id: hashToken(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await deleteSession(hashToken(token));
  }
  store.delete(COOKIE);
}

function toUser(user: UserDocument): Omit<CurrentUser, "sessionId"> {
  const { _id, username, displayName, avatar } = user;
  const admins = parseUsernameList(process.env.ADMIN_USERNAMES);
  return {
    id: _id,
    username,
    displayName,
    avatar,
    isAdmin: admins.includes(username),
  };
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

let dummyHash: Promise<string> | undefined;

/** Checked against when the username does not exist. */
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  return dummyHash;
}
