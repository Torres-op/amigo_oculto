import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listAdminParticipants } from "@/lib/admin";
import { createGroupWithDraw } from "@/lib/groups";
import {
  completeClaim,
  findGroupBySlug,
  listAvailableParticipants,
  listParticipantEntries,
  releaseReservation,
  reserveParticipant,
} from "@/lib/participants";
import { createGroupSchema } from "@/lib/validation";
import { getReceiverView } from "@/lib/wishes";
import { Participant } from "@/models/Participant";
import {
  HOOK_TIMEOUT_MS,
  connectTestDatabase,
  disconnectTestDatabase,
  testUri,
} from "./database";

const PRIVATE_MARKERS = [
  "adminTokenHash",
  "exclusions",
  "receiverId",
  "email",
  "codeHash",
  "sessionVersion",
  "@example.com",
];

function expectNoPrivateData(value: unknown) {
  const serialized = JSON.stringify(value);

  for (const marker of PRIVATE_MARKERS) {
    expect(serialized).not.toContain(marker);
  }
}

describe.skipIf(!testUri)("public data exposure", () => {
  let slug: string;
  let groupId: string;
  let anaId: string;
  let brunoId: string;

  beforeAll(async () => {
    await connectTestDatabase("privacy");

    const created = await createGroupWithDraw(
      createGroupSchema.parse({
        name: "Natal",
        eventDate: "2026-12-24",
        budget: "R$ 100",
        participants: ["Ana", "Bruno", "Carla", "Davi"],
        exclusions: [["Ana", "Bruno"]],
      }),
    );
    const group = await findGroupBySlug(created.slug);
    const participants = await Participant.find({ groupId: group?.id }).lean();

    slug = created.slug;
    groupId = group?.id ?? "";
    anaId = String(
      participants.find((participant) => participant.name === "Ana")?._id,
    );
    brunoId = String(
      participants.find((participant) => participant.name === "Bruno")?._id,
    );

    await completeClaim(groupId, anaId, "ana@example.com");
  }, HOOK_TIMEOUT_MS);

  afterAll(disconnectTestDatabase, HOOK_TIMEOUT_MS);

  it("exposes only public group fields", async () => {
    const group = await findGroupBySlug(slug);

    expect(Object.keys(group ?? {}).sort()).toEqual([
      "budget",
      "eventDate",
      "id",
      "name",
      "slug",
    ]);
    expectNoPrivateData(group);
  });

  it("lists available names with only id and name", async () => {
    const available = await listAvailableParticipants(groupId);

    expect(available.map((participant) => Object.keys(participant).sort())).toEqual(
      Array.from({ length: 3 }, () => ["id", "name"]),
    );
    expectNoPrivateData(available);
  });

  it("lists every name with only id, name and entry status", async () => {
    await reserveParticipant(groupId, brunoId, false);

    try {
      const entries = await listParticipantEntries(groupId);

      expect(entries.map((entry) => Object.keys(entry).sort())).toEqual(
        Array.from({ length: 4 }, () => ["id", "name", "status"]),
      );
      expect(entries.map(({ name, status }) => [name, status])).toEqual([
        ["Carla", "available"],
        ["Davi", "available"],
        ["Ana", "taken"],
        ["Bruno", "reserved"],
      ]);
      expectNoPrivateData(entries);
    } finally {
      await releaseReservation(groupId, brunoId);
    }
  });

  it("shows only the name and wishes of a receiver", async () => {
    const receiver = await getReceiverView(groupId, anaId);

    expect(Object.keys(receiver ?? {}).sort()).toEqual(["name", "wishes"]);
    expectNoPrivateData(receiver);
  });

  it("shows the admin only masked emails and no draw data", async () => {
    const participants = await listAdminParticipants(groupId);
    const serialized = JSON.stringify(participants);

    expect(serialized).toContain("an***@example.com");
    expect(serialized).not.toContain("ana@example.com");
    expect(serialized).not.toContain("receiverId");
  });
});
