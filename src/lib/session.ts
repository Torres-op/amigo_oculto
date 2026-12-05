import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { getAppSecret } from "@/lib/env";

const SESSION_COOKIE_PREFIX = "amigo_session_";
const PENDING_COOKIE_PREFIX = "amigo_pending_";
const SESSION_AUDIENCE = "participant-session";
const PENDING_AUDIENCE = "pending-verification";
const SESSION_MAX_AGE_SECONDS = 60 * 24 * 60 * 60;
const PENDING_MAX_AGE_SECONDS = 15 * 60;
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;
const SLUG_PATTERN = /^[a-z0-9-]{1,80}$/;

export interface SessionPayload {
  participantId: string;
  groupId: string;
  version: number;
}

export type PendingPurpose = "claim" | "return";

export interface PendingVerification {
  groupId: string;
  participantId: string | null;
  email: string;
  purpose: PendingPurpose;
}

function getSigningKey(): Uint8Array {
  return new TextEncoder().encode(getAppSecret());
}

export function sessionCookieName(slug: string): string {
  return cookieName(SESSION_COOKIE_PREFIX, slug);
}

export function pendingCookieName(slug: string): string {
  return cookieName(PENDING_COOKIE_PREFIX, slug);
}

function cookieName(prefix: string, slug: string): string {
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error("Invalid group slug for cookie name");
  }

  return `${prefix}${slug}`;
}

function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

async function signToken(
  payload: JWTPayload,
  audience: string,
  maxAgeSeconds: number,
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setAudience(audience)
    .setExpirationTime(`${maxAgeSeconds}s`)
    .sign(getSigningKey());
}

async function verifyToken(
  token: string | undefined,
  audience: string,
): Promise<JWTPayload | null> {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSigningKey(), {
      audience,
      algorithms: ["HS256"],
    });

    return payload;
  } catch {
    return null;
  }
}

function isObjectId(value: unknown): value is string {
  return typeof value === "string" && OBJECT_ID_PATTERN.test(value);
}

export function parseSessionPayload(
  payload: JWTPayload | null,
): SessionPayload | null {
  if (
    !payload ||
    !isObjectId(payload.participantId) ||
    !isObjectId(payload.groupId) ||
    typeof payload.version !== "number"
  ) {
    return null;
  }

  return {
    participantId: payload.participantId,
    groupId: payload.groupId,
    version: payload.version,
  };
}

export function parsePendingPayload(
  payload: JWTPayload | null,
): PendingVerification | null {
  if (
    !payload ||
    !isObjectId(payload.groupId) ||
    !(payload.participantId === null || isObjectId(payload.participantId)) ||
    typeof payload.email !== "string" ||
    (payload.purpose !== "claim" && payload.purpose !== "return")
  ) {
    return null;
  }

  return {
    groupId: payload.groupId,
    participantId: payload.participantId,
    email: payload.email,
    purpose: payload.purpose,
  };
}

export async function createSession(
  slug: string,
  session: SessionPayload,
): Promise<void> {
  const token = await signToken(
    { ...session },
    SESSION_AUDIENCE,
    SESSION_MAX_AGE_SECONDS,
  );

  (await cookies()).set(
    sessionCookieName(slug),
    token,
    cookieOptions(SESSION_MAX_AGE_SECONDS),
  );
}

export async function readSession(
  slug: string,
): Promise<SessionPayload | null> {
  if (!isValidSlug(slug)) {
    return null;
  }

  const token = (await cookies()).get(sessionCookieName(slug))?.value;

  return parseSessionPayload(await verifyToken(token, SESSION_AUDIENCE));
}

export async function clearSession(slug: string): Promise<void> {
  (await cookies()).set(sessionCookieName(slug), "", cookieOptions(0));
}

export async function setPendingVerification(
  slug: string,
  pending: PendingVerification,
): Promise<void> {
  const token = await signToken(
    { ...pending },
    PENDING_AUDIENCE,
    PENDING_MAX_AGE_SECONDS,
  );

  (await cookies()).set(
    pendingCookieName(slug),
    token,
    cookieOptions(PENDING_MAX_AGE_SECONDS),
  );
}

export async function readPendingVerification(
  slug: string,
): Promise<PendingVerification | null> {
  if (!isValidSlug(slug)) {
    return null;
  }

  const token = (await cookies()).get(pendingCookieName(slug))?.value;

  return parsePendingPayload(await verifyToken(token, PENDING_AUDIENCE));
}

export async function clearPendingVerification(slug: string): Promise<void> {
  (await cookies()).set(pendingCookieName(slug), "", cookieOptions(0));
}
