import { describe, expect, it } from "vitest";
import {
  OTP_LENGTH,
  generateOtpCode,
  hashOtpCode,
  otpHashesMatch,
} from "@/lib/otp";

const secret = "a".repeat(32);
const participantId = "64b7f0c2a1b2c3d4e5f60718";

describe("generateOtpCode", () => {
  it("generates six digit codes", () => {
    for (let run = 0; run < 500; run++) {
      expect(generateOtpCode()).toMatch(new RegExp(`^\\d{${OTP_LENGTH}}$`));
    }
  });

  it("generates different codes", () => {
    const codes = new Set(Array.from({ length: 50 }, generateOtpCode));

    expect(codes.size).toBeGreaterThan(40);
  });
});

describe("hashOtpCode", () => {
  it("never returns the code itself", () => {
    const hash = hashOtpCode(participantId, "123456", secret);

    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toContain("123456");
  });

  it("depends on the participant and the secret", () => {
    const hash = hashOtpCode(participantId, "123456", secret);

    expect(hashOtpCode("64b7f0c2a1b2c3d4e5f60719", "123456", secret)).not.toBe(
      hash,
    );
    expect(hashOtpCode(participantId, "123456", "b".repeat(32))).not.toBe(hash);
  });
});

describe("otpHashesMatch", () => {
  it("matches equal hashes", () => {
    const hash = hashOtpCode(participantId, "123456", secret);

    expect(otpHashesMatch(hash, hashOtpCode(participantId, "123456", secret))).toBe(
      true,
    );
  });

  it("rejects different hashes", () => {
    const hash = hashOtpCode(participantId, "123456", secret);

    expect(otpHashesMatch(hash, hashOtpCode(participantId, "654321", secret))).toBe(
      false,
    );
    expect(otpHashesMatch(hash, "abc")).toBe(false);
  });
});
