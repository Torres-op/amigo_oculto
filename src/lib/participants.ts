import { Types } from "mongoose";
import { cache } from "react";
import { connectToDatabase } from "@/lib/db";
import { compareNames } from "@/lib/format";
import { findActiveOtp } from "@/lib/otp";
import { readSession, type PendingVerification } from "@/lib/session";
import { Group } from "@/models/Group";
import { OTP_TTL_MS } from "@/models/OtpCode";
import { Participant, type Wish } from "@/models/Participant";

export const RESERVATION_TTL_MS = OTP_TTL_MS;

export interface PublicGroup {
  id: string;
  slug: string;
  name: string;
  eventDate: Date | null;
  budget: string | null;
}

export interface AvailableParticipant {
  id: string;
  name: string;
}

export type ParticipantEntryStatus = "available" | "taken" | "reserved";

export interface ParticipantEntry {
  id: string;
  name: string;
  status: ParticipantEntryStatus;
}

export interface ParticipantSummary {
  id: string;
  name: string;
  claimed: boolean;
  pendingClaimUntil: Date | null;
  reservationActive: boolean;
  email: string | null;
  sessionVersion: number;
}

export interface CurrentParticipant {
  group: PublicGroup;
  participant: {
    id: string;
    name: string;
    email: string | null;
    receiverId: string | null;
    wishes: Wish[];
  };
}

export type CompleteClaimResult =
  | { status: "claimed"; sessionVersion: number }
  | { status: "taken" }
  | { status: "email_in_use" };

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export function isValidObjectId(value: string): boolean {
  return /^[a-f0-9]{24}$/i.test(value);
}

function availabilityFilter(now: Date) {
  return {
    claimed: false,
    $or: [{ pendingClaimUntil: null }, { pendingClaimUntil: { $lt: now } }],
  };
}

export const findGroupBySlug = cache(
  async (slug: string): Promise<PublicGroup | null> => {
    await connectToDatabase();

    const group = await Group.findOne({ slug: slug.toLowerCase() })
      .select("slug name eventDate budget")
      .lean();

    if (!group) {
      return null;
    }

    return {
      id: group._id.toString(),
      slug: group.slug,
      name: group.name,
      eventDate: group.eventDate,
      budget: group.budget,
    };
  },
);

export async function listAvailableParticipants(
  groupId: string,
  now: Date = new Date(),
): Promise<AvailableParticipant[]> {
  await connectToDatabase();

  const participants = await Participant.find({
    groupId,
    ...availabilityFilter(now),
  })
    .select("name")
    .lean();

  return participants
    .map((participant) => ({
      id: participant._id.toString(),
      name: participant.name,
    }))
    .sort((first, second) => compareNames(first.name, second.name));
}

function entryStatus(
  claimed: boolean,
  pendingClaimUntil: Date | null,
  now: Date,
): ParticipantEntryStatus {
  if (claimed) {
    return "taken";
  }

  return pendingClaimUntil !== null &&
    pendingClaimUntil.getTime() >= now.getTime()
    ? "reserved"
    : "available";
}

export async function listParticipantEntries(
  groupId: string,
  now: Date = new Date(),
): Promise<ParticipantEntry[]> {
  await connectToDatabase();

  const participants = await Participant.find({ groupId })
    .select("name claimed pendingClaimUntil")
    .lean();

  return participants
    .map((participant) => ({
      id: participant._id.toString(),
      name: participant.name,
      status: entryStatus(
        participant.claimed,
        participant.pendingClaimUntil,
        now,
      ),
    }))
    .sort((first, second) => {
      const firstAvailable = first.status === "available" ? 0 : 1;
      const secondAvailable = second.status === "available" ? 0 : 1;

      return (
        firstAvailable - secondAvailable || compareNames(first.name, second.name)
      );
    });
}

export async function findParticipantInGroup(
  groupId: string,
  participantId: string,
  now: Date = new Date(),
): Promise<ParticipantSummary | null> {
  if (!isValidObjectId(participantId)) {
    return null;
  }

  await connectToDatabase();

  const participant = await Participant.findOne({ _id: participantId, groupId })
    .select("name claimed pendingClaimUntil email sessionVersion")
    .lean();

  if (!participant) {
    return null;
  }

  return {
    id: participant._id.toString(),
    name: participant.name,
    claimed: participant.claimed,
    pendingClaimUntil: participant.pendingClaimUntil,
    reservationActive:
      participant.pendingClaimUntil !== null &&
      participant.pendingClaimUntil.getTime() > now.getTime(),
    email: participant.email,
    sessionVersion: participant.sessionVersion,
  };
}

export async function findClaimedParticipantByEmail(
  groupId: string,
  email: string,
): Promise<ParticipantSummary | null> {
  await connectToDatabase();

  const participant = await Participant.findOne({
    groupId,
    email,
    claimed: true,
  })
    .select("_id")
    .lean();

  return participant
    ? findParticipantInGroup(groupId, participant._id.toString())
    : null;
}

export async function isEmailUsedByAnotherParticipant(
  groupId: string,
  participantId: string,
  email: string,
): Promise<boolean> {
  await connectToDatabase();

  const existing = await Participant.exists({
    groupId,
    email,
    _id: { $ne: new Types.ObjectId(participantId) },
  });

  return existing !== null;
}

export async function reserveParticipant(
  groupId: string,
  participantId: string,
  ownsReservation: boolean,
  now: Date = new Date(),
): Promise<boolean> {
  await connectToDatabase();

  const filter = ownsReservation
    ? { _id: participantId, groupId, claimed: false }
    : { _id: participantId, groupId, ...availabilityFilter(now) };

  const reserved = await Participant.findOneAndUpdate(
    filter,
    { $set: { pendingClaimUntil: new Date(now.getTime() + RESERVATION_TTL_MS) } },
    { returnDocument: "after", projection: { _id: 1 } },
  ).lean();

  return reserved !== null;
}

export async function releaseReservation(
  groupId: string,
  participantId: string,
): Promise<void> {
  await connectToDatabase();
  await Participant.updateOne(
    { _id: participantId, groupId, claimed: false },
    { $set: { pendingClaimUntil: null } },
  );
}

export async function findPendingClaimParticipant(
  groupId: string,
  pending: PendingVerification | null,
  now: Date = new Date(),
): Promise<ParticipantSummary | null> {
  if (
    !pending ||
    pending.purpose !== "claim" ||
    pending.groupId !== groupId ||
    !pending.participantId
  ) {
    return null;
  }

  const participant = await findParticipantInGroup(
    groupId,
    pending.participantId,
    now,
  );

  if (!participant || participant.claimed || !participant.reservationActive) {
    return null;
  }

  const otp = await findActiveOtp(participant.id, now);

  return otp?.email === pending.email ? participant : null;
}

export async function findPendingClaimForEmail(
  groupId: string,
  pending: PendingVerification | null,
  email: string,
  now: Date = new Date(),
): Promise<ParticipantSummary | null> {
  if (pending?.email !== email) {
    return null;
  }

  return findPendingClaimParticipant(groupId, pending, now);
}

export async function completeClaim(
  groupId: string,
  participantId: string,
  email: string,
): Promise<CompleteClaimResult> {
  await connectToDatabase();

  try {
    const participant = await Participant.findOneAndUpdate(
      { _id: participantId, groupId, claimed: false },
      { $set: { claimed: true, email, pendingClaimUntil: null } },
      { returnDocument: "after", projection: { sessionVersion: 1 } },
    ).lean();

    return participant
      ? { status: "claimed", sessionVersion: participant.sessionVersion }
      : { status: "taken" };
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return { status: "email_in_use" };
    }

    throw error;
  }
}

export async function getCurrentParticipant(
  slug: string,
): Promise<CurrentParticipant | null> {
  const session = await readSession(slug);

  if (!session) {
    return null;
  }

  const group = await findGroupBySlug(slug);

  if (!group || group.id !== session.groupId) {
    return null;
  }

  const participant = await Participant.findOne({
    _id: session.participantId,
    groupId: group.id,
    claimed: true,
  })
    .select("name email receiverId wishes sessionVersion")
    .lean();

  if (!participant || participant.sessionVersion !== session.version) {
    return null;
  }

  return {
    group,
    participant: {
      id: participant._id.toString(),
      name: participant.name,
      email: participant.email,
      receiverId: participant.receiverId?.toString() ?? null,
      wishes: participant.wishes,
    },
  };
}
