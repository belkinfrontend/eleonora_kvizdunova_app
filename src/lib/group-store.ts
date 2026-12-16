import { MongoServerError, type ObjectId } from "mongodb";
import { createGroupId, type GroupInput } from "./groups.ts";
import { withIndexes } from "./mongodb.ts";

const DUPLICATE_KEY = 11000;

export interface GroupDocument {
  _id: string;
  name: string;
  description: string;
  createdAt: Date;
}

export interface MembershipDocument {
  groupId: string;
  userId: ObjectId;
  joinedAt: Date;
}

/** All groups, oldest first. */
export async function listGroups(): Promise<GroupDocument[]> {
  return (await groups()).find().sort({ createdAt: 1, _id: 1 }).toArray();
}

export async function findGroup(id: string): Promise<GroupDocument | null> {
  return (await groups()).findOne({ _id: id });
}

/** Saves a new group. If its ID is taken, the next free one is used. */
export async function insertGroup(input: GroupInput): Promise<GroupDocument> {
  const takenIds: string[] = [];
  for (;;) {
    const group: GroupDocument = {
      _id: createGroupId(input.name, takenIds),
      ...input,
      createdAt: new Date(),
    };
    try {
      await (await groups()).insertOne(group);
      return group;
    } catch (error) {
      if (!(error instanceof MongoServerError && error.code === DUPLICATE_KEY)) {
        throw error;
      }
      takenIds.push(group._id);
    }
  }
}

/** Joining twice changes nothing. */
export async function addMember(groupId: string, userId: ObjectId): Promise<void> {
  await (await memberships()).updateOne(
    { groupId, userId },
    { $setOnInsert: { joinedAt: new Date() } },
    { upsert: true },
  );
}

export async function removeMember(
  groupId: string,
  userId: ObjectId,
): Promise<void> {
  await (await memberships()).deleteOne({ groupId, userId });
}

/** Memberships of the given groups, or of every group. */
export async function listMemberships(
  groupIds?: string[],
): Promise<MembershipDocument[]> {
  const filter = groupIds ? { groupId: { $in: groupIds } } : {};
  return (await memberships()).find(filter).sort({ joinedAt: 1 }).toArray();
}

export async function listGroupIdsOf(userId: ObjectId): Promise<string[]> {
  const documents = await (await memberships())
    .find({ userId }, { projection: { _id: 0, groupId: 1 } })
    .toArray();
  return documents.map((document) => document.groupId);
}

const groups = withIndexes<GroupDocument>("groups", async (collection) => {
  await collection.createIndex({ createdAt: 1 });
});

const memberships = withIndexes<MembershipDocument>(
  "memberships",
  async (collection) => {
    await collection.createIndex({ groupId: 1, userId: 1 }, { unique: true });
    await collection.createIndex({ userId: 1 });
  },
);
