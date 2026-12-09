import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createGroupWithDraw } from "@/lib/groups";
import { hashToken } from "@/lib/tokens";
import { createGroupSchema } from "@/lib/validation";
import { Group } from "@/models/Group";
import { OtpCode } from "@/models/OtpCode";
import { Participant } from "@/models/Participant";
import {
  HOOK_TIMEOUT_MS,
  connectTestDatabase,
  disconnectTestDatabase,
  testUri,
} from "./database";

describe.skipIf(!testUri)("createGroupWithDraw with MongoDB", () => {
  beforeAll(() => connectTestDatabase("create-group"), HOOK_TIMEOUT_MS);

  afterAll(disconnectTestDatabase, HOOK_TIMEOUT_MS);

  it("persists the group, participants and a valid draw", async () => {
    const input = createGroupSchema.parse({
      name: "Natal da Família Silva",
      eventDate: "2026-12-24",
      budget: "R$ 100",
      participants: ["Ana", "Bruno", "Carla", "Davi", "Elisa"],
      exclusions: [["Ana", "Bruno"]],
    });

    const created = await createGroupWithDraw(input);
    const group = await Group.findOne({ slug: created.slug }).lean();

    expect(group).not.toBeNull();
    expect(group?.adminTokenHash).toBe(hashToken(created.adminToken));
    expect(group?.exclusions).toHaveLength(1);

    const participants = await Participant.find({ groupId: group?._id }).lean();
    const ids = participants.map((participant) => participant._id.toString());
    const receivers = participants.map((participant) =>
      participant.receiverId?.toString(),
    );
    const byName = new Map(
      participants.map((participant) => [participant.name, participant]),
    );

    expect(participants).toHaveLength(5);
    expect([...receivers].sort()).toEqual([...ids].sort());
    expect(
      participants.every(
        (participant) => !participant.receiverId?.equals(participant._id),
      ),
    ).toBe(true);
    expect(
      byName.get("Ana")?.receiverId?.equals(byName.get("Bruno")?._id ?? ""),
    ).toBe(false);
    expect(
      byName.get("Bruno")?.receiverId?.equals(byName.get("Ana")?._id ?? ""),
    ).toBe(false);
  });

  it("allows many participants without email but not a repeated email", async () => {
    const groupId = new mongoose.Types.ObjectId();

    await Participant.create([
      { groupId, name: "Ana" },
      { groupId, name: "Bruno" },
      { groupId, name: "Carla", email: "carla@example.com" },
    ]);

    await expect(
      Participant.create({ groupId, name: "Davi", email: "CARLA@example.com" }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("creates the TTL index for access codes", async () => {
    const indexes = await OtpCode.collection.indexes();
    const ttlIndex = indexes.find((index) => index.key.expiresAt === 1);

    expect(ttlIndex?.expireAfterSeconds).toBe(0);
  });
});
