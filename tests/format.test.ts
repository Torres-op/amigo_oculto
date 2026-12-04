import { describe, expect, it } from "vitest";
import { accessCodeEmail, escapeHtml } from "@/lib/email-templates";
import { compareNames, formatEventDate, maskEmail } from "@/lib/format";
import { emailSchema, otpCodeSchema } from "@/lib/validation";

describe("formatEventDate", () => {
  it("formats dates in Brazilian Portuguese without timezone shifts", () => {
    expect(formatEventDate(new Date("2026-12-24T12:00:00.000Z"))).toBe(
      "24 de dezembro de 2026",
    );
  });
});

describe("maskEmail", () => {
  it("keeps only the first two letters and the domain", () => {
    expect(maskEmail("maria@gmail.com")).toBe("ma***@gmail.com");
  });

  it("handles invalid values", () => {
    expect(maskEmail("invalido")).toBe("***");
  });
});

describe("compareNames", () => {
  it("sorts names ignoring accents and case", () => {
    expect(["Éder", "bruno", "Ana"].sort(compareNames)).toEqual([
      "Ana",
      "bruno",
      "Éder",
    ]);
  });
});

describe("emailSchema", () => {
  it("normalizes valid emails", () => {
    expect(emailSchema.parse("  Maria@Gmail.COM ")).toBe("maria@gmail.com");
  });

  it("rejects invalid emails", () => {
    expect(emailSchema.safeParse("maria").success).toBe(false);
    expect(emailSchema.safeParse("").success).toBe(false);
  });
});

describe("otpCodeSchema", () => {
  it("accepts six digits ignoring spaces", () => {
    expect(otpCodeSchema.parse(" 123 456 ")).toBe("123456");
  });

  it("rejects incomplete codes", () => {
    expect(otpCodeSchema.safeParse("12345").success).toBe(false);
  });
});

describe("accessCodeEmail", () => {
  it("escapes user provided names in the HTML", () => {
    const message = accessCodeEmail({
      to: "ana@example.com",
      groupName: "<script>alert(1)</script>",
      participantName: "Ana & Bia",
      code: "123456",
    });

    expect(message.html).not.toContain("<script>");
    expect(message.html).toContain(escapeHtml("<script>alert(1)</script>"));
    expect(message.html).toContain("Ana &amp; Bia");
    expect(message.text).toContain("123456");
    expect(message.subject).toContain("123456");
  });
});
