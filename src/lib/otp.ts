import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { connectToDatabase } from "@/lib/db";
import { getAppSecret } from "@/lib/env";
import { OTP_MAX_ATTEMPTS, OTP_TTL_MS, OtpCode } from "@/models/OtpCode";

export const OTP_RESEND_INTERVAL_MS = 60 * 1000;
export const OTP_LENGTH = 6;

export type CreateOtpResult =
  | { status: "created"; code: string }
  | { status: "rate_limited"; retryAfterSeconds: number };

export type VerifyOtpResult =
  | { status: "valid"; email: string }
  | { status: "invalid"; remainingAttempts: number }
  | { status: "locked" }
  | { status: "expired" };

export function generateOtpCode(): string {
  return randomInt(0, 10 ** OTP_LENGTH)
    .toString()
    .padStart(OTP_LENGTH, "0");
}

export function hashOtpCode(
  participantId: string,
  code: string,
  secret: string = getAppSecret(),
): string {
  return createHmac("sha256", secret)
    .update(`${participantId}:${code}`)
    .digest("hex");
}

export function otpHashesMatch(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");

  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export async function createOtp(
  participantId: string,
  email: string,
  now: Date = new Date(),
): Promise<CreateOtpResult> {
  await connectToDatabase();

  const latest = await OtpCode.findOne({ participantId })
    .sort({ createdAt: -1 })
    .select("createdAt")
    .lean();

  if (latest) {
    const elapsed = now.getTime() - latest.createdAt.getTime();

    if (elapsed < OTP_RESEND_INTERVAL_MS) {
      return {
        status: "rate_limited",
        retryAfterSeconds: Math.ceil((OTP_RESEND_INTERVAL_MS - elapsed) / 1000),
      };
    }
  }

  const code = generateOtpCode();

  await OtpCode.deleteMany({ participantId });
  await OtpCode.create({
    participantId,
    email,
    codeHash: hashOtpCode(participantId, code),
    attempts: 0,
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
  });

  return { status: "created", code };
}

export async function discardOtps(participantId: string): Promise<void> {
  await connectToDatabase();
  await OtpCode.deleteMany({ participantId });
}

export async function verifyOtp(
  participantId: string,
  code: string,
  now: Date = new Date(),
): Promise<VerifyOtpResult> {
  await connectToDatabase();

  const otp = await OtpCode.findOneAndUpdate(
    {
      participantId,
      expiresAt: { $gt: now },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" },
  ).lean();

  if (!otp) {
    const exhausted = await OtpCode.exists({
      participantId,
      expiresAt: { $gt: now },
    });

    return exhausted ? { status: "locked" } : { status: "expired" };
  }

  if (otpHashesMatch(otp.codeHash, hashOtpCode(participantId, code))) {
    await OtpCode.deleteMany({ participantId });
    return { status: "valid", email: otp.email };
  }

  const remainingAttempts = OTP_MAX_ATTEMPTS - otp.attempts;

  return remainingAttempts > 0
    ? { status: "invalid", remainingAttempts }
    : { status: "locked" };
}

export interface ActiveOtp {
  email: string;
  sentAt: Date;
}

export async function findActiveOtp(
  participantId: string,
  now: Date = new Date(),
): Promise<ActiveOtp | null> {
  await connectToDatabase();

  const otp = await OtpCode.findOne({
    participantId,
    expiresAt: { $gt: now },
  })
    .sort({ createdAt: -1 })
    .select("email createdAt")
    .lean();

  return otp ? { email: otp.email, sentAt: otp.createdAt } : null;
}

export function resendWaitSeconds(sentAt: Date, now: Date = new Date()): number {
  const elapsed = now.getTime() - sentAt.getTime();

  return Math.max(0, Math.ceil((OTP_RESEND_INTERVAL_MS - elapsed) / 1000));
}
