import { Error as MongooseError, Types, type Document } from "mongoose";
import { describe, expect, it } from "vitest";
import { Group } from "@/models/Group";
import { OtpCode } from "@/models/OtpCode";
import { MAX_WISHES, Participant } from "@/models/Participant";

async function validationErrors(document: Document) {
  try {
    await document.validate();
    return undefined;
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      return error.errors;
    }
    throw error;
  }
}

describe("Group model", () => {
  const baseGroup = {
    slug: "natal-silva-2026-k3f9",
    name: "Natal da Família Silva",
    adminTokenHash: "hash",
  };

  it("accepts a valid group with default values", async () => {
    const group = new Group(baseGroup);

    expect(await validationErrors(group)).toBeUndefined();
    expect(group.eventDate).toBeNull();
    expect(group.budget).toBeNull();
    expect(group.exclusions).toHaveLength(0);
  });

  it("rejects exclusions without two different participants", async () => {
    const id = new Types.ObjectId();
    const group = new Group({ ...baseGroup, exclusions: [[id, id]] });

    expect((await validationErrors(group))?.exclusions).toBeDefined();
  });

  it("accepts a valid exclusion pair", async () => {
    const group = new Group({
      ...baseGroup,
      exclusions: [[new Types.ObjectId(), new Types.ObjectId()]],
    });

    expect(await validationErrors(group)).toBeUndefined();
  });
});

describe("Participant model", () => {
  const baseParticipant = () => ({
    groupId: new Types.ObjectId(),
    name: "Maria",
  });

  it("starts unclaimed and without email", async () => {
    const participant = new Participant(baseParticipant());

    expect(await validationErrors(participant)).toBeUndefined();
    expect(participant.claimed).toBe(false);
    expect(participant.email).toBeNull();
    expect(participant.pendingClaimUntil).toBeNull();
    expect(participant.receiverId).toBeNull();
    expect(participant.notifiedFirstWish).toBe(false);
    expect(participant.sessionVersion).toBe(0);
  });

  it("stores email in lowercase", () => {
    const participant = new Participant({
      ...baseParticipant(),
      email: "  Maria@Gmail.COM ",
    });

    expect(participant.email).toBe("maria@gmail.com");
  });

  it("requires url for link wishes", async () => {
    const participant = new Participant({
      ...baseParticipant(),
      wishes: [{ type: "link", title: "Livro" }],
    });

    const errors = await validationErrors(participant);

    expect(errors?.["wishes.0.url"]).toBeDefined();
  });

  it("accepts text wishes without url", async () => {
    const participant = new Participant({
      ...baseParticipant(),
      wishes: [{ type: "text", title: "Meia de lã", note: "Tamanho 40" }],
    });

    expect(await validationErrors(participant)).toBeUndefined();
  });

  it(`rejects more than ${MAX_WISHES} wishes`, async () => {
    const wishes = Array.from({ length: MAX_WISHES + 1 }, (_, index) => ({
      type: "text",
      title: `Item ${index + 1}`,
    }));
    const participant = new Participant({ ...baseParticipant(), wishes });

    expect((await validationErrors(participant))?.wishes).toBeDefined();
  });
});

describe("OtpCode model", () => {
  it("starts with zero attempts", async () => {
    const otp = new OtpCode({
      participantId: new Types.ObjectId(),
      email: "maria@gmail.com",
      codeHash: "hash",
      expiresAt: new Date(Date.now() + 60_000),
    });

    expect(await validationErrors(otp)).toBeUndefined();
    expect(otp.attempts).toBe(0);
  });

  it("defines a TTL index on expiresAt", () => {
    const ttlIndex = OtpCode.schema
      .indexes()
      .find(([fields]) => "expiresAt" in fields);

    expect(ttlIndex?.[1]).toMatchObject({ expireAfterSeconds: 0 });
  });
});
