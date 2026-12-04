import { describe, expect, it } from "vitest";
import { createGroupSlug, slugify } from "@/lib/slug";
import { generateAdminToken, hashToken } from "@/lib/tokens";

describe("slugify", () => {
  it("creates a readable slug without accents", () => {
    expect(slugify("Natal da Família Silva 2026")).toBe(
      "natal-da-familia-silva-2026",
    );
  });

  it("removes symbols and repeated separators", () => {
    expect(slugify("  Amigo   Secreto!!! @ Casa  ")).toBe(
      "amigo-secreto-casa",
    );
  });

  it("limits the slug length without trailing separators", () => {
    const slug = slugify("a".repeat(39) + " bbbbbbbbbb");

    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("createGroupSlug", () => {
  it("appends a random suffix", () => {
    expect(createGroupSlug("Natal Silva")).toMatch(/^natal-silva-[a-z0-9]{6}$/);
  });

  it("uses a fallback when the name has no valid characters", () => {
    expect(createGroupSlug("!!!")).toMatch(/^amigo-secreto-[a-z0-9]{6}$/);
  });

  it("generates different slugs for the same name", () => {
    expect(createGroupSlug("Natal")).not.toBe(createGroupSlug("Natal"));
  });
});

describe("admin token", () => {
  it("generates a base64url token with 32 random bytes", () => {
    const token = generateAdminToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateAdminToken()).not.toBe(token);
  });

  it("hashes tokens with SHA-256 deterministically", () => {
    const token = generateAdminToken();

    expect(hashToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toBe(token);
  });
});
