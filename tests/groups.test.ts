import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DrawError } from "@/lib/draw";
import { createGroupWithDraw } from "@/lib/groups";
import { hashToken } from "@/lib/tokens";
import { createGroupSchema } from "@/lib/validation";
import { Group } from "@/models/Group";
import { Participant } from "@/models/Participant";

vi.mock("@/lib/db", () => ({
  connectToDatabase: vi.fn(),
}));

vi.mock("@/models/Group", () => ({
  Group: {
    create: vi.fn(),
    deleteOne: vi.fn(),
  },
}));

vi.mock("@/models/Participant", () => ({
  Participant: {
    insertMany: vi.fn(),
  },
}));

interface InsertedParticipant {
  _id: Types.ObjectId;
  groupId: Types.ObjectId;
  name: string;
  receiverId: Types.ObjectId;
}

const groupCreate = vi.mocked(Group.create);
const groupDeleteOne = vi.mocked(Group.deleteOne);
const participantInsertMany = vi.mocked(Participant.insertMany);

const input = createGroupSchema.parse({
  name: "Natal Silva",
  eventDate: "2026-12-24",
  budget: "R$ 100",
  participants: ["Ana", "Bruno", "Carla", "Davi", "Elisa"],
  exclusions: [["Ana", "Bruno"]],
});

function insertedParticipants(): InsertedParticipant[] {
  return participantInsertMany.mock.calls[0][0] as InsertedParticipant[];
}

describe("createGroupWithDraw", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    groupCreate.mockImplementation((async (data: Record<string, unknown>) => ({
      ...data,
      _id: new Types.ObjectId(),
    })) as never);
    participantInsertMany.mockResolvedValue([] as never);
  });

  it("stores only the hash of the admin token", async () => {
    const result = await createGroupWithDraw(input);
    const groupData = groupCreate.mock.calls[0][0] as Record<string, unknown>;

    expect(groupData.adminTokenHash).toBe(hashToken(result.adminToken));
    expect(JSON.stringify(groupData)).not.toContain(result.adminToken);
  });

  it("creates a readable slug from the event name", async () => {
    const result = await createGroupWithDraw(input);

    expect(result.slug).toMatch(/^natal-silva-[a-z0-9]{6}$/);
  });

  it("creates every participant with a receiver forming a single cycle", async () => {
    await createGroupWithDraw(input);

    const participants = insertedParticipants();
    const receiverByGiver = new Map(
      participants.map((participant) => [
        participant._id.toString(),
        participant.receiverId.toString(),
      ]),
    );
    const visited = new Set<string>();
    let current = participants[0]._id.toString();

    for (let step = 0; step < participants.length; step++) {
      visited.add(current);
      current = receiverByGiver.get(current) ?? "";
    }

    expect(participants.map((participant) => participant.name)).toEqual(
      input.participants,
    );
    expect(visited.size).toBe(participants.length);
    expect(current).toBe(participants[0]._id.toString());
  });

  it("stores exclusions by participant id and respects them in the draw", async () => {
    for (let run = 0; run < 50; run++) {
      vi.clearAllMocks();
      await createGroupWithDraw(input);

      const participants = insertedParticipants();
      const groupData = groupCreate.mock.calls[0][0] as {
        exclusions: Types.ObjectId[][];
      };
      const ana = participants.find((participant) => participant.name === "Ana");
      const bruno = participants.find(
        (participant) => participant.name === "Bruno",
      );

      expect(groupData.exclusions).toEqual([[ana?._id, bruno?._id]]);
      expect(ana?.receiverId.equals(bruno?._id ?? "")).toBe(false);
      expect(bruno?.receiverId.equals(ana?._id ?? "")).toBe(false);
    }
  });

  it("retries with a new slug when the slug already exists", async () => {
    groupCreate.mockRejectedValueOnce(
      Object.assign(new Error("duplicate"), { code: 11000 }),
    );

    await createGroupWithDraw(input);

    expect(groupCreate).toHaveBeenCalledTimes(2);
  });

  it("removes the group when participants cannot be saved", async () => {
    participantInsertMany.mockRejectedValueOnce(new Error("insert failed"));

    await expect(createGroupWithDraw(input)).rejects.toThrow("insert failed");
    expect(groupDeleteOne).toHaveBeenCalledTimes(1);
  });

  it("does not touch the database when the draw is impossible", async () => {
    const impossible = createGroupSchema.parse({
      name: "Natal",
      eventDate: "",
      budget: "",
      participants: ["Ana", "Bruno", "Carla"],
      exclusions: [
        ["Ana", "Bruno"],
        ["Ana", "Carla"],
      ],
    });

    await expect(createGroupWithDraw(impossible)).rejects.toThrow(DrawError);
    expect(groupCreate).not.toHaveBeenCalled();
    expect(participantInsertMany).not.toHaveBeenCalled();
  });
});
