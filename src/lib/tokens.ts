import { createHash, randomBytes, randomInt } from "node:crypto";

const READABLE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

export function generateAdminToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function randomReadableString(length: number): string {
  return Array.from(
    { length },
    () => READABLE_ALPHABET[randomInt(0, READABLE_ALPHABET.length)],
  ).join("");
}
