import { describe, expect, it } from "vitest";
import {
  accessCodeEmail,
  escapeHtml,
  organizerLinkEmail,
} from "@/lib/email-templates";
import { compareNames, maskEmail } from "@/lib/format";
import { emailSchema, otpCodeSchema } from "@/lib/validation";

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

describe("organizerLinkEmail", () => {
  const adminUrl =
    "http://localhost:3000/admin/abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG";
  const publicUrl = "http://localhost:3000/g/los-torres-lustosa";

  it("sends both links with the organizer subject", () => {
    const message = organizerLinkEmail({
      to: "lourdes@example.com",
      groupName: "Los Torres Lustosa",
      adminUrl,
      publicUrl,
    });

    expect(message.to).toBe("lourdes@example.com");
    expect(message.subject).toBe(
      "Seu link de organizador do amigo secreto Los Torres Lustosa",
    );
    expect(message.html).toContain(`href="${adminUrl}"`);
    expect(message.html).toContain(`href="${publicUrl}"`);
    expect(message.text).toContain(adminUrl);
    expect(message.text).toContain(publicUrl);
  });

  it("escapes the group name and links in the HTML", () => {
    const message = organizerLinkEmail({
      to: "lourdes@example.com",
      groupName: "<script>alert(1)</script>",
      adminUrl: `${adminUrl}"><img src=x>`,
      publicUrl: `${publicUrl}?a=1&b=2`,
    });

    expect(message.html).not.toContain("<script>");
    expect(message.html).not.toContain("<img src=x>");
    expect(message.html).toContain(escapeHtml("<script>alert(1)</script>"));
    expect(message.html).toContain(`${publicUrl}?a=1&amp;b=2`);
  });
});
