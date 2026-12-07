import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addParticipantToDraw,
  findGroupByAdminToken,
  listAdminParticipants,
  listExclusionPairNames,
  redrawGroup,
  releaseParticipant,
  releaseParticipantReservation,
  removeParticipantFromDraw,
  updateGroupDetails,
  type AdminGroup,
} from "@/lib/admin";
import { sendEmail } from "@/lib/email";
import { createGroupWithDraw } from "@/lib/groups";
import { createOtp } from "@/lib/otp";
import { completeClaim } from "@/lib/participants";
import { generateAdminToken } from "@/lib/tokens";
import {
  addParticipantSchema,
  createGroupSchema,
  groupDetailsSchema,
} from "@/lib/validation";
import { Group } from "@/models/Group";
import { OtpCode } from "@/models/OtpCode";
import { Participant } from "@/models/Participant";
import {
  HOOK_TIMEOUT_MS,
  connectTestDatabase,
  disconnectTestDatabase,
  testUri,
} from "./database";

vi.mock("@/lib/email", () => ({
  sendEmail: vi.fn(),
}));

const sendEmailMock = vi.mocked(sendEmail);
const context = {
  groupName: "Natal",
  myAreaUrl: "http://localhost:3000/g/natal/minha-area",
};

interface Snapshot {
  receivers: Map<string, string>;
  names: Map<string, string>;
}

async function snapshot(groupId: string): Promise<Snapshot> {
  const participants = await Participant.find({ groupId }).lean();

  return {
    receivers: new Map(
      participants.map((participant) => [
        participant._id.toString(),
        String(participant.receiverId),
      ]),
    ),
    names: new Map(
      participants.map((participant) => [
        participant.name,
        participant._id.toString(),
      ]),
    ),
  };
}

function isSingleCycle(receivers: Map<string, string>): boolean {
  const ids = [...receivers.keys()];
  const visited = new Set<string>();
  let current = ids[0];

  for (let step = 0; step < ids.length; step++) {
    if (visited.has(current) || receivers.get(current) === current) {
      return false;
    }

    visited.add(current);
    current = receivers.get(current) ?? "";
  }

  return current === ids[0] && visited.size === ids.length;
}

function changedGivers(before: Map<string, string>, after: Map<string, string>) {
  return [...before.keys()].filter(
    (id) => after.has(id) && after.get(id) !== before.get(id),
  );
}

describe.skipIf(!testUri)("admin panel with MongoDB", () => {
  let token: string;
  let group: AdminGroup;

  beforeAll(() => connectTestDatabase("admin"), HOOK_TIMEOUT_MS);

  afterAll(disconnectTestDatabase, HOOK_TIMEOUT_MS);

  async function createGroup(names: string[], exclusions: string[][] = []) {
    const created = await createGroupWithDraw(
      createGroupSchema.parse({
        name: "Natal",
        eventDate: "",
        budget: "",
        participants: names,
        exclusions,
      }),
    );

    token = created.adminToken;
    group = (await findGroupByAdminToken(token)) as AdminGroup;
  }

  async function reloadGroup() {
    const stored = await Group.findById(group.id).lean();

    group = {
      ...group,
      exclusions: (stored?.exclusions ?? []).map(([first, second]) => [
        first.toString(),
        second.toString(),
      ]),
    };
  }

  async function claimAll() {
    const { names } = await snapshot(group.id);

    for (const [name, id] of names) {
      await completeClaim(group.id, id, `${name.toLowerCase()}@example.com`);
    }
  }

  beforeEach(async () => {
    sendEmailMock.mockReset();
    await createGroup(["Ana", "Bruno", "Carla", "Davi"], [["Ana", "Bruno"]]);
  });

  it("finds the group only with the right admin token", async () => {
    expect(group.name).toBe("Natal");
    expect(group.exclusions).toHaveLength(1);
    expect(await findGroupByAdminToken(generateAdminToken())).toBeNull();
    expect(await findGroupByAdminToken("curto")).toBeNull();
  });

  it("lists participants with status and masked email only", async () => {
    const { names } = await snapshot(group.id);

    await completeClaim(group.id, names.get("Ana")!, "maria@gmail.com");

    const participants = await listAdminParticipants(group.id);
    const serialized = JSON.stringify(participants);

    expect(participants.map((participant) => participant.name)).toEqual([
      "Ana",
      "Bruno",
      "Carla",
      "Davi",
    ]);
    expect(participants[0]).toEqual({
      id: names.get("Ana"),
      name: "Ana",
      claimed: true,
      reservationActive: false,
      maskedEmail: "ma***@gmail.com",
    });
    expect(participants[1].claimed).toBe(false);
    expect(serialized).not.toContain("maria@gmail.com");
    expect(serialized).not.toContain("receiver");
  });

  it("marks a participant with an active reservation as confirming", async () => {
    const { names } = await snapshot(group.id);
    const now = new Date("2026-12-01T12:00:00.000Z");

    await Participant.updateOne(
      { _id: names.get("Bruno") },
      { $set: { pendingClaimUntil: new Date(now.getTime() + 60_000) } },
    );
    await Participant.updateOne(
      { _id: names.get("Carla") },
      { $set: { pendingClaimUntil: new Date(now.getTime() - 60_000) } },
    );

    const participants = await listAdminParticipants(group.id, now);
    const status = Object.fromEntries(
      participants.map((participant) => [
        participant.name,
        participant.reservationActive,
      ]),
    );

    expect(status).toEqual({
      Ana: false,
      Bruno: true,
      Carla: false,
      Davi: false,
    });
  });

  it("releases an active reservation without touching the draw", async () => {
    const before = await snapshot(group.id);
    const brunoId = before.names.get("Bruno")!;
    const carlaId = before.names.get("Carla")!;
    const now = new Date();

    await Participant.updateOne(
      { _id: brunoId },
      { $set: { pendingClaimUntil: new Date(now.getTime() + 600_000) } },
    );
    await createOtp(brunoId, "bruno@example.com");

    expect(await releaseParticipantReservation(group.id, brunoId, now)).toBe(
      true,
    );

    const bruno = await Participant.findById(brunoId).lean();
    const after = await snapshot(group.id);

    expect(bruno).toMatchObject({ claimed: false, pendingClaimUntil: null });
    expect(after.receivers).toEqual(before.receivers);
    expect(await OtpCode.countDocuments({ participantId: brunoId })).toBe(0);
    expect(await releaseParticipantReservation(group.id, brunoId, now)).toBe(
      false,
    );
    expect(await releaseParticipantReservation(group.id, carlaId, now)).toBe(
      false,
    );
    expect(await releaseParticipantReservation(group.id, "invalido", now)).toBe(
      false,
    );
  });

  it("names the exclusion pairs and skips removed participants", async () => {
    const participants = await listAdminParticipants(group.id);
    const { names } = await snapshot(group.id);
    const removedId = new Participant()._id.toString();

    expect(listExclusionPairNames(group.exclusions, participants)).toEqual([
      {
        key: [names.get("Ana"), names.get("Bruno")].sort().join(":"),
        names: ["Ana", "Bruno"],
      },
    ]);

    const pairs = listExclusionPairNames(
      [
        [names.get("Davi")!, names.get("Carla")!],
        [names.get("Bruno")!, names.get("Ana")!],
        ...group.exclusions,
        [names.get("Carla")!, removedId],
      ],
      participants,
    );

    expect(pairs.map((pair) => pair.names)).toEqual([
      ["Ana", "Bruno"],
      ["Carla", "Davi"],
    ]);
    expect(listExclusionPairNames([], participants)).toEqual([]);
  });

  it("updates the group details", async () => {
    await updateGroupDetails(
      group.id,
      groupDetailsSchema.parse({
        name: "Natal 2026",
        eventDate: "2026-12-25",
        budget: "R$ 150",
      }),
    );

    const stored = await Group.findById(group.id).lean();

    expect(stored).toMatchObject({ name: "Natal 2026", budget: "R$ 150" });
    expect(stored?.eventDate?.toISOString()).toBe("2026-12-25T12:00:00.000Z");
  });

  it("releases a participant without changing the draw", async () => {
    const before = await snapshot(group.id);
    const anaId = before.names.get("Ana")!;

    await completeClaim(group.id, anaId, "ana@example.com");
    await Participant.updateOne(
      { _id: anaId },
      {
        $push: { wishes: { type: "text", title: "Errado", createdAt: new Date() } },
        $set: { notifiedFirstWish: true },
      },
    );
    await createOtp(anaId, "ana@example.com");

    expect(await releaseParticipant(group.id, anaId)).toBe(true);

    const ana = await Participant.findById(anaId).lean();
    const after = await snapshot(group.id);

    expect(ana).toMatchObject({
      claimed: false,
      email: null,
      pendingClaimUntil: null,
      wishes: [],
      notifiedFirstWish: false,
      sessionVersion: 1,
    });
    expect(after.receivers).toEqual(before.receivers);
    expect(await OtpCode.countDocuments({ participantId: anaId })).toBe(0);
    expect(await releaseParticipant(group.id, anaId)).toBe(false);
  });

  it("adds a participant changing only one giver and notifying them", async () => {
    await claimAll();

    const before = await snapshot(group.id);
    const result = await addParticipantToDraw(
      group,
      addParticipantSchema.parse({ name: "Elisa", exclusionWith: "" }),
      context,
    );
    const after = await snapshot(group.id);
    const elisaId = after.names.get("Elisa")!;
    const changed = changedGivers(before.receivers, after.receivers);

    expect(result).toEqual({ status: "added", notified: 1 });
    expect(after.receivers.size).toBe(5);
    expect(isSingleCycle(after.receivers)).toBe(true);
    expect(changed).toHaveLength(1);
    expect(after.receivers.get(changed[0])).toBe(elisaId);
    expect(after.receivers.get(elisaId)).toBe(before.receivers.get(changed[0]));
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(sendEmailMock.mock.calls[0][0]).toMatchObject({
      subject: "Seu amigo secreto mudou",
    });
    expect(sendEmailMock.mock.calls[0][0].text).not.toContain("Elisa");
  });

  it("does not notify a changed giver who has not entered yet", async () => {
    const result = await addParticipantToDraw(
      group,
      addParticipantSchema.parse({ name: "Elisa", exclusionWith: "" }),
      context,
    );

    expect(result).toEqual({ status: "added", notified: 0 });
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("adds a participant with a new exclusion and respects it", async () => {
    for (let run = 0; run < 10; run++) {
      await createGroup(["Ana", "Bruno", "Carla", "Davi"]);

      const current = await snapshot(group.id);
      const carlaId = current.names.get("Carla")!;
      const result = await addParticipantToDraw(
        group,
        addParticipantSchema.parse({ name: "Elisa", exclusionWith: carlaId }),
        context,
      );
      const after = await snapshot(group.id);
      const elisaId = after.names.get("Elisa")!;
      const stored = await Group.findById(group.id).lean();

      expect(result.status).toBe("added");
      expect(after.receivers.get(elisaId)).not.toBe(carlaId);
      expect(after.receivers.get(carlaId)).not.toBe(elisaId);
      expect(stored?.exclusions.map((pair) => pair.map(String))).toEqual([
        [elisaId, carlaId],
      ]);
    }
  });

  it("rejects duplicated names and unknown exclusions", async () => {
    expect(
      await addParticipantToDraw(
        group,
        addParticipantSchema.parse({ name: "ana", exclusionWith: "" }),
        context,
      ),
    ).toEqual({ status: "duplicate_name" });
    expect(
      await addParticipantToDraw(
        group,
        addParticipantSchema.parse({
          name: "Elisa",
          exclusionWith: "64b7f0c2a1b2c3d4e5f60718",
        }),
        context,
      ),
    ).toEqual({ status: "invalid_exclusion" });
    expect(await Participant.countDocuments({ groupId: group.id })).toBe(4);
  });

  it("removes a participant changing only their giver", async () => {
    await claimAll();

    const before = await snapshot(group.id);
    const carlaId = before.names.get("Carla")!;
    const giverOfCarla = [...before.receivers].find(
      ([, receiverId]) => receiverId === carlaId,
    )?.[0];

    await createOtp(carlaId, "carla@example.com");

    const result = await removeParticipantFromDraw(group, carlaId, context);
    const after = await snapshot(group.id);

    expect(result.status).toBe("removed");
    expect(after.receivers.size).toBe(3);
    expect(after.receivers.has(carlaId)).toBe(false);
    expect([...after.receivers.values()]).not.toContain(carlaId);
    expect(isSingleCycle(after.receivers)).toBe(true);
    expect(changedGivers(before.receivers, after.receivers)).toEqual([
      giverOfCarla,
    ]);
    expect(after.receivers.get(giverOfCarla!)).toBe(
      before.receivers.get(carlaId),
    );
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(await OtpCode.countDocuments({ participantId: carlaId })).toBe(0);
  });

  it("removes exclusions of a removed participant", async () => {
    const { names } = await snapshot(group.id);

    await removeParticipantFromDraw(group, names.get("Ana")!, context);
    await reloadGroup();

    expect(group.exclusions).toEqual([]);
  });

  it("warns when the removal creates a forbidden pair", async () => {
    let warned = false;

    for (let run = 0; run < 30 && !warned; run++) {
      await createGroup(["Ana", "Bruno", "Carla", "Davi"]);

      const { receivers, names } = await snapshot(group.id);
      const removedId = names.get("Carla")!;
      const giver = [...receivers].find(([, receiver]) => receiver === removedId)![0];
      const nextReceiver = receivers.get(removedId)!;

      if (giver === nextReceiver) {
        continue;
      }

      await Group.updateOne(
        { _id: group.id },
        { $set: { exclusions: [[giver, nextReceiver]] } },
      );
      await reloadGroup();

      const result = await removeParticipantFromDraw(group, removedId, context);

      expect(result).toMatchObject({
        status: "removed",
        warning: expect.stringContaining("refazer o sorteio"),
      });
      warned = true;
    }

    expect(warned).toBe(true);
  });

  it("does not remove below the minimum of three participants", async () => {
    await createGroup(["Ana", "Bruno", "Carla"]);

    const before = await snapshot(group.id);
    const result = await removeParticipantFromDraw(
      group,
      before.names.get("Ana")!,
      context,
    );

    expect(result.status).toBe("draw_failed");
    expect((await snapshot(group.id)).receivers).toEqual(before.receivers);
  });

  it("redraws everyone respecting exclusions and notifies who changed", async () => {
    await claimAll();

    const { names } = await snapshot(group.id);
    const anaId = names.get("Ana")!;
    const brunoId = names.get("Bruno")!;

    for (let run = 0; run < 10; run++) {
      sendEmailMock.mockReset();

      const before = await snapshot(group.id);
      const result = await redrawGroup(group, context);
      const after = await snapshot(group.id);
      const changed = changedGivers(before.receivers, after.receivers);

      expect(result).toEqual({
        status: "redrawn",
        changed: changed.length,
        notified: changed.length,
      });
      expect(isSingleCycle(after.receivers)).toBe(true);
      expect(after.receivers.get(anaId)).not.toBe(brunoId);
      expect(after.receivers.get(brunoId)).not.toBe(anaId);
      expect(sendEmailMock).toHaveBeenCalledTimes(changed.length);
    }
  });

  it("reports an impossible redraw without changing anything", async () => {
    await createGroup(["Ana", "Bruno", "Carla"]);

    const { names } = await snapshot(group.id);

    await Group.updateOne(
      { _id: group.id },
      {
        $set: {
          exclusions: [
            [names.get("Ana"), names.get("Bruno")],
            [names.get("Ana"), names.get("Carla")],
          ],
        },
      },
    );
    await reloadGroup();

    const before = await snapshot(group.id);

    expect((await redrawGroup(group, context)).status).toBe("draw_failed");
    expect((await snapshot(group.id)).receivers).toEqual(before.receivers);
  });
});
