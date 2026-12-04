import { describe, expect, it, vi } from "vitest";
import { parsePendingPayload, parseSessionPayload } from "@/lib/session";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const groupId = "64b7f0c2a1b2c3d4e5f60718";
const participantId = "64b7f0c2a1b2c3d4e5f60719";

describe("parseSessionPayload", () => {
  it("accepts a valid payload", () => {
    expect(parseSessionPayload({ participantId, groupId, version: 0 })).toEqual({
      participantId,
      groupId,
      version: 0,
    });
  });

  it("rejects missing or malformed fields", () => {
    expect(parseSessionPayload(null)).toBeNull();
    expect(parseSessionPayload({ participantId, groupId })).toBeNull();
    expect(
      parseSessionPayload({ participantId: "abc", groupId, version: 0 }),
    ).toBeNull();
    expect(
      parseSessionPayload({ participantId, groupId: 123, version: 0 }),
    ).toBeNull();
  });
});

describe("parsePendingPayload", () => {
  it("accepts claim and return payloads", () => {
    expect(
      parsePendingPayload({
        groupId,
        participantId,
        email: "ana@example.com",
        purpose: "claim",
      }),
    ).toMatchObject({ purpose: "claim", participantId });

    expect(
      parsePendingPayload({
        groupId,
        participantId: null,
        email: "ana@example.com",
        purpose: "return",
      }),
    ).toMatchObject({ purpose: "return", participantId: null });
  });

  it("rejects unknown purposes and malformed ids", () => {
    expect(
      parsePendingPayload({
        groupId,
        participantId,
        email: "ana@example.com",
        purpose: "admin",
      }),
    ).toBeNull();
    expect(
      parsePendingPayload({
        groupId,
        participantId: "not-an-id",
        email: "ana@example.com",
        purpose: "claim",
      }),
    ).toBeNull();
  });
});
