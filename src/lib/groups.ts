import { Types, type HydratedDocument } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { drawCycle, type Exclusion } from "@/lib/draw";
import { createGroupSlug } from "@/lib/slug";
import { generateAdminToken, hashToken } from "@/lib/tokens";
import { normalizeName, type CreateGroupInput } from "@/lib/validation";
import { Group, type GroupAttributes } from "@/models/Group";
import { Participant } from "@/models/Participant";

const MAX_SLUG_ATTEMPTS = 5;

export interface CreatedGroup {
  name: string;
  slug: string;
  adminToken: string;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function resolveParticipantId(
  idsByName: Map<string, Types.ObjectId>,
  name: string,
): Types.ObjectId {
  const id = idsByName.get(normalizeName(name));

  if (!id) {
    throw new Error(`Unknown participant in exclusion: ${name}`);
  }

  return id;
}

async function insertGroupWithUniqueSlug(
  data: Omit<GroupAttributes, "slug" | "createdAt" | "updatedAt">,
): Promise<HydratedDocument<GroupAttributes>> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await Group.create({ ...data, slug: createGroupSlug(data.name) });
    } catch (error) {
      if (!isDuplicateKeyError(error) || attempt >= MAX_SLUG_ATTEMPTS) {
        throw error;
      }
    }
  }
}

export async function createGroupWithDraw(
  input: CreateGroupInput,
): Promise<CreatedGroup> {
  const participants = input.participants.map((name) => ({
    _id: new Types.ObjectId(),
    name,
  }));
  const idsByName = new Map(
    participants.map((participant) => [
      normalizeName(participant.name),
      participant._id,
    ]),
  );
  const exclusions = input.exclusions.map(
    ([first, second]) =>
      [
        resolveParticipantId(idsByName, first),
        resolveParticipantId(idsByName, second),
      ] as const,
  );
  const assignments = drawCycle(
    participants.map((participant) => participant._id.toString()),
    exclusions.map(
      ([first, second]): Exclusion => [first.toString(), second.toString()],
    ),
  );
  const adminToken = generateAdminToken();

  await connectToDatabase();

  const group = await insertGroupWithUniqueSlug({
    name: input.name,
    eventDate: input.eventDate,
    budget: input.budget,
    adminTokenHash: hashToken(adminToken),
    exclusions: exclusions.map(([first, second]) => [first, second]),
  });

  try {
    await Participant.insertMany(
      participants.map((participant) => ({
        _id: participant._id,
        groupId: group._id,
        name: participant.name,
        receiverId: new Types.ObjectId(
          assignments.get(participant._id.toString()),
        ),
      })),
    );
  } catch (error) {
    await Group.deleteOne({ _id: group._id });
    throw error;
  }

  return { name: group.name, slug: group.slug, adminToken };
}
