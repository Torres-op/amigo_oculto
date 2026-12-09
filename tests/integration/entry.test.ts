import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createGroupWithDraw } from "@/lib/groups";
import { createOtp, verifyOtp } from "@/lib/otp";
import {
  completeClaim,
  findClaimedParticipantByEmail,
  findParticipantInGroup,
  findPendingClaimForEmail,
  findPendingClaimParticipant,
  isEmailUsedByAnotherParticipant,
  listAvailableParticipants,
  releaseReservation,
  reserveParticipant,
} from "@/lib/participants";
import type { PendingVerification } from "@/lib/session";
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

interface TestGroup {
  groupId: string;
  ids: Record<string, string>;
}

async function createTestGroup(): Promise<TestGroup> {
  const created = await createGroupWithDraw(
    createGroupSchema.parse({
      name: "Natal",
      eventDate: "",
      budget: "",
      participants: ["Ana", "Bruno", "Carla", "Davi"],
      exclusions: [],
    }),
  );
  const group = await Group.findOne({ slug: created.slug }).lean();
  const participants = await Participant.find({ groupId: group?._id }).lean();

  return {
    groupId: String(group?._id),
    ids: Object.fromEntries(
      participants.map((participant) => [
        participant.name,
        participant._id.toString(),
      ]),
    ),
  };
}

describe.skipIf(!testUri)("participant entry with MongoDB", () => {
  let group: TestGroup;

  beforeAll(() => connectTestDatabase("entry"), HOOK_TIMEOUT_MS);

  afterAll(disconnectTestDatabase, HOOK_TIMEOUT_MS);

  beforeEach(async () => {
    group = await createTestGroup();
  });

  it("lets only one of two simultaneous requests reserve a name", async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        reserveParticipant(group.groupId, group.ids.Ana, false),
      ),
    );

    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("hides reserved and claimed names from the public list", async () => {
    await reserveParticipant(group.groupId, group.ids.Ana, false);
    await reserveParticipant(group.groupId, group.ids.Bruno, false);
    await completeClaim(group.groupId, group.ids.Bruno, "bruno@example.com");

    const available = await listAvailableParticipants(group.groupId);

    expect(available.map((participant) => participant.name)).toEqual([
      "Carla",
      "Davi",
    ]);
  });

  it("shows a name again after the reservation expires or is released", async () => {
    const past = new Date(Date.now() - 11 * 60 * 1000);

    await reserveParticipant(group.groupId, group.ids.Ana, false, past);
    await reserveParticipant(group.groupId, group.ids.Bruno, false);
    await releaseReservation(group.groupId, group.ids.Bruno);

    const available = await listAvailableParticipants(group.groupId);

    expect(available.map((participant) => participant.name)).toContain("Ana");
    expect(available.map((participant) => participant.name)).toContain("Bruno");
  });

  it("allows the owner to renew an active reservation", async () => {
    await reserveParticipant(group.groupId, group.ids.Ana, false);

    expect(await reserveParticipant(group.groupId, group.ids.Ana, false)).toBe(
      false,
    );
    expect(await reserveParticipant(group.groupId, group.ids.Ana, true)).toBe(
      true,
    );
  });

  it("marks the participant as claimed only after the claim is completed", async () => {
    await reserveParticipant(group.groupId, group.ids.Ana, false);

    const before = await findParticipantInGroup(group.groupId, group.ids.Ana);
    const claim = await completeClaim(
      group.groupId,
      group.ids.Ana,
      "ana@example.com",
    );
    const after = await findParticipantInGroup(group.groupId, group.ids.Ana);

    expect(before?.claimed).toBe(false);
    expect(before?.reservationActive).toBe(true);
    expect(claim).toEqual({ status: "claimed", sessionVersion: 0 });
    expect(after).toMatchObject({
      claimed: true,
      email: "ana@example.com",
      pendingClaimUntil: null,
    });
    expect(
      await completeClaim(group.groupId, group.ids.Ana, "ana@example.com"),
    ).toEqual({ status: "taken" });
  });

  it("prevents two participants of the same group from using one email", async () => {
    await completeClaim(group.groupId, group.ids.Ana, "familia@example.com");

    expect(
      await isEmailUsedByAnotherParticipant(
        group.groupId,
        group.ids.Bruno,
        "familia@example.com",
      ),
    ).toBe(true);
    expect(
      await completeClaim(group.groupId, group.ids.Bruno, "familia@example.com"),
    ).toEqual({ status: "email_in_use" });
  });

  it("finds claimed participants by email only inside the same group", async () => {
    const other = await createTestGroup();

    await completeClaim(group.groupId, group.ids.Ana, "ana@example.com");

    expect(
      (await findClaimedParticipantByEmail(group.groupId, "ana@example.com"))
        ?.name,
    ).toBe("Ana");
    expect(
      await findClaimedParticipantByEmail(other.groupId, "ana@example.com"),
    ).toBeNull();
  });

  it("limits new codes to one per minute per participant", async () => {
    const first = await createOtp(group.ids.Ana, "ana@example.com");
    const second = await createOtp(group.ids.Ana, "ana@example.com");
    const later = await createOtp(
      group.ids.Ana,
      "ana@example.com",
      new Date(Date.now() + 61 * 1000),
    );

    expect(first.status).toBe("created");
    expect(second.status).toBe("rate_limited");
    expect(later.status).toBe("created");
    expect(await OtpCode.countDocuments({ participantId: group.ids.Ana })).toBe(
      1,
    );
  });

  it("stores only the hash of the code", async () => {
    const otp = await createOtp(group.ids.Ana, "ana@example.com");
    const stored = await OtpCode.findOne({ participantId: group.ids.Ana }).lean();

    expect(otp.status).toBe("created");

    if (otp.status === "created") {
      expect(stored?.codeHash).not.toContain(otp.code);
      expect(JSON.stringify(stored)).not.toContain(`"${otp.code}"`);
    }
  });

  it("validates the right code once", async () => {
    const otp = await createOtp(group.ids.Ana, "ana@example.com");

    if (otp.status !== "created") {
      throw new Error("Expected a new code");
    }

    expect(await verifyOtp(group.ids.Ana, otp.code)).toEqual({
      status: "valid",
      email: "ana@example.com",
    });
    expect(await verifyOtp(group.ids.Ana, otp.code)).toEqual({
      status: "expired",
    });
  });

  it("locks the code after five wrong attempts", async () => {
    const otp = await createOtp(group.ids.Ana, "ana@example.com");

    if (otp.status !== "created") {
      throw new Error("Expected a new code");
    }

    const wrongCode = otp.code === "000000" ? "111111" : "000000";
    const results = [];

    for (let attempt = 0; attempt < 5; attempt++) {
      results.push(await verifyOtp(group.ids.Ana, wrongCode));
    }

    expect(results.slice(0, 4)).toEqual([
      { status: "invalid", remainingAttempts: 4 },
      { status: "invalid", remainingAttempts: 3 },
      { status: "invalid", remainingAttempts: 2 },
      { status: "invalid", remainingAttempts: 1 },
    ]);
    expect(results[4]).toEqual({ status: "locked" });
    expect(await verifyOtp(group.ids.Ana, otp.code)).toEqual({
      status: "locked",
    });
  });

  it("rejects expired codes", async () => {
    const otp = await createOtp(group.ids.Ana, "ana@example.com");

    if (otp.status !== "created") {
      throw new Error("Expected a new code");
    }

    expect(
      await verifyOtp(
        group.ids.Ana,
        otp.code,
        new Date(Date.now() + 11 * 60 * 1000),
      ),
    ).toEqual({ status: "expired" });
  });

  describe("pending claim continuation", () => {
    function claimPending(email: string): PendingVerification {
      return {
        groupId: group.groupId,
        participantId: group.ids.Ana,
        email,
        purpose: "claim",
      };
    }

    async function startClaim(email: string): Promise<void> {
      await reserveParticipant(group.groupId, group.ids.Ana, false);
      await createOtp(group.ids.Ana, email);
    }

    it("keeps a pending claim when the same email asks to enter again", async () => {
      await startClaim("ana@example.com");

      const found = await findPendingClaimForEmail(
        group.groupId,
        claimPending("ana@example.com"),
        "ana@example.com",
      );

      expect(found?.name).toBe("Ana");
    });

    it("ignores the pending claim for a different email", async () => {
      await startClaim("ana@example.com");

      expect(
        await findPendingClaimForEmail(
          group.groupId,
          claimPending("ana@example.com"),
          "outra@example.com",
        ),
      ).toBeNull();
    });

    it("ignores pending returns, other groups and expired reservations", async () => {
      const other = await createTestGroup();

      await startClaim("ana@example.com");

      expect(
        await findPendingClaimForEmail(
          group.groupId,
          { ...claimPending("ana@example.com"), purpose: "return" },
          "ana@example.com",
        ),
      ).toBeNull();
      expect(
        await findPendingClaimParticipant(
          other.groupId,
          claimPending("ana@example.com"),
        ),
      ).toBeNull();
      expect(
        await findPendingClaimParticipant(
          group.groupId,
          claimPending("ana@example.com"),
          new Date(Date.now() + 11 * 60 * 1000),
        ),
      ).toBeNull();
    });

    it("stops matching once the reservation is released or the code belongs to another email", async () => {
      await startClaim("ana@example.com");

      expect(
        await findPendingClaimParticipant(
          group.groupId,
          claimPending("trocado@example.com"),
        ),
      ).toBeNull();

      await releaseReservation(group.groupId, group.ids.Ana);

      expect(
        await findPendingClaimParticipant(
          group.groupId,
          claimPending("ana@example.com"),
        ),
      ).toBeNull();
    });
  });
});
