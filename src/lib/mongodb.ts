import { attachDatabasePool } from "@vercel/functions";
import { MongoClient, type Collection, type Db } from "mongodb";
import type { Movie } from "@/types";

export interface GameDocument {
  _id: string;
  title: string;
  date: string;
  movies: Movie[];
  version: number;
  updatedAt: Date;
}

// Kept on globalThis so hot reloading does not open a new pool each time.
const globalStore = globalThis as { mongoClient?: MongoClient };

export function getGamesCollection(): Collection<GameDocument> {
  return getDatabase().collection("games");
}

export function getDatabase(): Db {
  return getClient().db(requireEnv("MONGODB_DB"));
}

/** Creates the indexes once per server instance; doing it again is harmless. */
export function withIndexes<T extends object>(
  name: string,
  createIndexes: (collection: Collection<T>) => Promise<void>,
): () => Promise<Collection<T>> {
  let ready: Promise<void> | undefined;
  return async () => {
    const collection = getDatabase().collection<T>(name);
    ready ??= createIndexes(collection).catch((error) => {
      ready = undefined;
      throw error;
    });
    await ready;
    return collection;
  };
}

/** Only for scripts: the app keeps its connection open. */
export async function closeDatabase(): Promise<void> {
  await globalStore.mongoClient?.close();
  globalStore.mongoClient = undefined;
}

function getClient(): MongoClient {
  if (!globalStore.mongoClient) {
    globalStore.mongoClient = new MongoClient(requireEnv("MONGODB_URI"), {
      maxIdleTimeMS: 5000,
      serverSelectionTimeoutMS: 5000,
    });
    // Lets Vercel close idle connections before it suspends a function.
    attachDatabasePool(globalStore.mongoClient);
  }
  return globalStore.mongoClient;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. See README.md.`);
  }
  return value;
}
