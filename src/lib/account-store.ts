import { MongoServerError, ObjectId } from "mongodb";
import type { MovieStatus, StatusMap } from "./movie-status.ts";
import { withIndexes } from "./mongodb.ts";
import type { Avatar } from "./users.ts";

const DUPLICATE_KEY = 11000;

export interface UserDocument {
  _id: ObjectId;
  username: string;
  displayName: string;
  passwordHash: string;
  avatar: Avatar;
  createdAt: Date;
}

interface SessionDocument {
  /** SHA-256 of the cookie token, so a database leak gives no sessions. */
  _id: string;
  userId: ObjectId;
  expiresAt: Date;
}

interface StatusDocument {
  userId: ObjectId;
  movieKey: string;
  status: MovieStatus;
  updatedAt: Date;
}

// Users

export async function insertUser(
  user: Omit<UserDocument, "_id" | "createdAt">,
): Promise<UserDocument | "taken"> {
  const document = { ...user, _id: new ObjectId(), createdAt: new Date() };
  try {
    await (await users()).insertOne(document);
    return document;
  } catch (error) {
    if (error instanceof MongoServerError && error.code === DUPLICATE_KEY) {
      return "taken";
    }
    throw error;
  }
}

export async function findUserByUsername(
  username: string,
): Promise<UserDocument | null> {
  return (await users()).findOne({ username });
}

export async function findUserById(id: ObjectId): Promise<UserDocument | null> {
  return (await users()).findOne({ _id: id });
}

export async function findUsersByIds(ids: ObjectId[]): Promise<UserDocument[]> {
  return ids.length === 0
    ? []
    : (await users()).find({ _id: { $in: ids } }).toArray();
}

export async function updateUserProfile(
  id: ObjectId,
  profile: Pick<UserDocument, "displayName" | "avatar">,
): Promise<void> {
  await (await users()).updateOne({ _id: id }, { $set: profile });
}

export async function updatePasswordHash(
  id: ObjectId,
  passwordHash: string,
): Promise<void> {
  await (await users()).updateOne({ _id: id }, { $set: { passwordHash } });
}

// Sessions

export async function insertSession(session: SessionDocument): Promise<void> {
  await (await sessions()).insertOne(session);
}

/** The session if it exists and has not expired. */
export async function findSession(
  id: string,
): Promise<SessionDocument | null> {
  // MongoDB removes expired sessions only about once a minute.
  return (await sessions()).findOne({ _id: id, expiresAt: { $gt: new Date() } });
}

export async function deleteSession(id: string): Promise<void> {
  await (await sessions()).deleteOne({ _id: id });
}

export async function deleteOtherSessions(
  userId: ObjectId,
  keepId: string,
): Promise<void> {
  await (await sessions()).deleteMany({ userId, _id: { $ne: keepId } });
}

// Movie statuses

export async function listStatuses(userId: ObjectId): Promise<StatusMap> {
  const documents = await (await statuses())
    // Older records may hold statuses that are no longer used.
    .find(
      { userId, status: "watched" },
      { projection: { _id: 0, movieKey: 1, status: 1 } },
    )
    .toArray();
  return Object.fromEntries(documents.map((doc) => [doc.movieKey, doc.status]));
}

/** Movies the given users have watched. */
export async function listWatchedBy(
  userIds: ObjectId[],
): Promise<{ userId: ObjectId; movieKey: string }[]> {
  if (userIds.length === 0) {
    return [];
  }
  return (await statuses())
    .find(
      { userId: { $in: userIds }, status: "watched" },
      { projection: { _id: 0, userId: 1, movieKey: 1 } },
    )
    .toArray();
}

/** Null removes the status. */
export async function saveStatus(
  userId: ObjectId,
  movieKey: string,
  status: MovieStatus | null,
): Promise<void> {
  const collection = await statuses();
  if (status === null) {
    await collection.deleteOne({ userId, movieKey });
  } else {
    await collection.updateOne(
      { userId, movieKey },
      { $set: { status, updatedAt: new Date() } },
      { upsert: true },
    );
  }
}

// Collections and their indexes

const users = withIndexes<UserDocument>("users", async (collection) => {
  await collection.createIndex({ username: 1 }, { unique: true });
});

const sessions = withIndexes<SessionDocument>("sessions", async (collection) => {
  await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await collection.createIndex({ userId: 1 });
});

const statuses = withIndexes<StatusDocument>("statuses", async (collection) => {
  await collection.createIndex({ userId: 1, movieKey: 1 }, { unique: true });
});
