import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Group } from "@/models/Group";
import { OtpCode } from "@/models/OtpCode";
import { Participant } from "@/models/Participant";

export const testUri = process.env.MONGODB_TEST_URI;
export const HOOK_TIMEOUT_MS = 60_000;

function withDatabaseSuffix(uri: string, suffix: string): string {
  const url = new URL(uri);
  const baseName = url.pathname.replace(/^\//, "") || "amigo-secreto-test";

  url.pathname = `/${baseName}-${suffix}`;

  return url.toString();
}

async function clearCollections(): Promise<void> {
  await Promise.all([
    Group.deleteMany({}),
    Participant.deleteMany({}),
    OtpCode.deleteMany({}),
  ]);
}

export async function connectTestDatabase(suffix: string): Promise<void> {
  if (!testUri) {
    throw new Error("MONGODB_TEST_URI is not defined");
  }

  process.env.MONGODB_URI = withDatabaseSuffix(testUri, suffix);
  process.env.JWT_SECRET ??= "integration-test-secret-with-32-characters";

  await connectToDatabase();
  await Promise.all([Group.init(), Participant.init(), OtpCode.init()]);
  await clearCollections();
}

export async function disconnectTestDatabase(): Promise<void> {
  await clearCollections();
  await mongoose.disconnect();
}
