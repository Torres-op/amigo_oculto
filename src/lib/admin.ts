import { randomInt } from "node:crypto";
import { Types } from "mongoose";
import { cache } from "react";
import { connectToDatabase } from "@/lib/db";
import {
  DrawError,
  drawCycle,
  insertIntoCycle,
  removeFromCycle,
  type Exclusion,
} from "@/lib/draw";
import { sendEmail } from "@/lib/email";
import { drawChangedEmail } from "@/lib/email-templates";
import { compareNames, maskEmail } from "@/lib/format";
import { isValidObjectId, releaseReservation } from "@/lib/participants";
import { hashToken } from "@/lib/tokens";
import {
  MAX_GROUP_PARTICIPANTS,
  adminTokenSchema,
  normalizeName,
  type AddParticipantInput,
  type ExclusionPairInput,
  type GroupDetailsInput,
} from "@/lib/validation";
import { Group } from "@/models/Group";
import { OtpCode } from "@/models/OtpCode";
import { Participant } from "@/models/Participant";

export interface AdminGroup {
  id: string;
  slug: string;
  name: string;
  eventDate: Date | null;
  budget: string | null;
  exclusions: Exclusion[];
}

export interface AdminParticipant {
  id: string;
  name: string;
  claimed: boolean;
  reservationActive: boolean;
  maskedEmail: string | null;
}

export interface AdminExclusionPair {
  key: string;
  names: [string, string];
}

export interface DrawNotificationContext {
  groupName: string;
  myAreaUrl: string;
}

export type AddParticipantResult =
  | { status: "added"; notified: number }
  | { status: "duplicate_name" }
  | { status: "invalid_exclusion" }
  | { status: "limit_reached" }
  | { status: "draw_failed"; message: string }
  | { status: "conflict" };

export type RemoveParticipantResult =
  | { status: "removed"; warning: string | null; notified: number }
  | { status: "not_found" }
  | { status: "draw_failed"; message: string }
  | { status: "conflict" };

export type AddExclusionResult =
  | { status: "added"; changed: number; notified: number }
  | { status: "invalid_participant" }
  | { status: "duplicate" }
  | { status: "impossible" }
  | { status: "conflict" };

export type RenameParticipantResult =
  | { status: "renamed" }
  | { status: "not_found" }
  | { status: "not_editable" }
  | { status: "duplicate_name" };

export type RedrawResult =
  | { status: "redrawn"; changed: number; notified: number }
  | { status: "draw_failed"; message: string };

interface ParticipantLink {
  id: string;
  name: string;
  receiverId: string | null;
}

export const findGroupByAdminToken = cache(
  async (token: string): Promise<AdminGroup | null> => {
    if (!adminTokenSchema.safeParse(token).success) {
      return null;
    }

    await connectToDatabase();

    const group = await Group.findOne({ adminTokenHash: hashToken(token) })
      .select("slug name eventDate budget exclusions")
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
      exclusions: group.exclusions.map(
        ([first, second]): Exclusion => [first.toString(), second.toString()],
      ),
    };
  },
);

export async function listAdminParticipants(
  groupId: string,
  now: Date = new Date(),
): Promise<AdminParticipant[]> {
  await connectToDatabase();

  const participants = await Participant.find({ groupId })
    .select("name claimed email pendingClaimUntil")
    .lean();

  return participants
    .map((participant) => ({
      id: participant._id.toString(),
      name: participant.name,
      claimed: participant.claimed,
      reservationActive:
        !participant.claimed &&
        participant.pendingClaimUntil != null &&
        participant.pendingClaimUntil.getTime() > now.getTime(),
      maskedEmail: participant.email ? maskEmail(participant.email) : null,
    }))
    .sort((first, second) => compareNames(first.name, second.name));
}

export function listExclusionPairNames(
  exclusions: readonly Exclusion[],
  participants: readonly { id: string; name: string }[],
): AdminExclusionPair[] {
  const names = new Map(
    participants.map((participant) => [participant.id, participant.name]),
  );
  const pairs = new Map<string, AdminExclusionPair>();

  for (const [firstId, secondId] of exclusions) {
    const first = names.get(firstId);
    const second = names.get(secondId);

    if (!first || !second || firstId === secondId) {
      continue;
    }

    const key = [firstId, secondId].sort().join(":");

    if (!pairs.has(key)) {
      const sorted = [first, second].sort(compareNames) as [string, string];
      pairs.set(key, { key, names: sorted });
    }
  }

  return [...pairs.values()].sort(
    (left, right) =>
      compareNames(left.names[0], right.names[0]) ||
      compareNames(left.names[1], right.names[1]),
  );
}

async function loadParticipantLinks(groupId: string): Promise<ParticipantLink[]> {
  const participants = await Participant.find({ groupId })
    .select("name receiverId")
    .lean();

  return participants.map((participant) => ({
    id: participant._id.toString(),
    name: participant.name,
    receiverId: participant.receiverId?.toString() ?? null,
  }));
}

function toAssignments(links: ParticipantLink[]): Map<string, string> {
  return new Map(
    links
      .filter((link) => link.receiverId !== null)
      .map((link) => [link.id, link.receiverId as string]),
  );
}

function toObjectIdPairs(exclusions: Exclusion[]): Types.ObjectId[][] {
  return exclusions.map(([first, second]) => [
    new Types.ObjectId(first),
    new Types.ObjectId(second),
  ]);
}

export async function notifyDrawChanged(
  groupId: string,
  participantIds: string[],
  { groupName, myAreaUrl }: DrawNotificationContext,
): Promise<number> {
  if (participantIds.length === 0) {
    return 0;
  }

  await connectToDatabase();

  const recipients = await Participant.find({
    _id: { $in: participantIds },
    groupId,
    claimed: true,
    email: { $type: "string" },
  })
    .select("name email")
    .lean();

  const results = await Promise.allSettled(
    recipients.map((recipient) =>
      sendEmail(
        drawChangedEmail({
          to: recipient.email as string,
          groupName,
          participantName: recipient.name,
          myAreaUrl,
        }),
      ),
    ),
  );

  results
    .filter((result) => result.status === "rejected")
    .forEach((result) =>
      console.error("Failed to send draw change notification", result.reason),
    );

  return results.filter((result) => result.status === "fulfilled").length;
}

export async function updateGroupDetails(
  groupId: string,
  input: GroupDetailsInput,
): Promise<void> {
  await connectToDatabase();
  await Group.updateOne(
    { _id: groupId },
    {
      $set: {
        name: input.name,
        eventDate: input.eventDate,
        budget: input.budget,
      },
    },
    { runValidators: true },
  );
}

export async function releaseParticipantReservation(
  groupId: string,
  participantId: string,
  now: Date = new Date(),
): Promise<boolean> {
  if (!isValidObjectId(participantId)) {
    return false;
  }

  await connectToDatabase();

  const reserved = await Participant.exists({
    _id: participantId,
    groupId,
    claimed: false,
    pendingClaimUntil: { $gt: now },
  });

  if (!reserved) {
    return false;
  }

  await releaseReservation(groupId, participantId);
  await OtpCode.deleteMany({ participantId });

  return true;
}

export async function releaseParticipant(
  groupId: string,
  participantId: string,
): Promise<boolean> {
  if (!isValidObjectId(participantId)) {
    return false;
  }

  await connectToDatabase();

  const result = await Participant.updateOne(
    { _id: participantId, groupId, claimed: true },
    {
      $set: {
        claimed: false,
        email: null,
        pendingClaimUntil: null,
        wishes: [],
        notifiedFirstWish: false,
      },
      $inc: { sessionVersion: 1 },
    },
  );

  if (result.matchedCount !== 1) {
    return false;
  }

  await OtpCode.deleteMany({ participantId });

  return true;
}

export async function addParticipantToDraw(
  group: AdminGroup,
  input: AddParticipantInput,
  context: DrawNotificationContext,
): Promise<AddParticipantResult> {
  await connectToDatabase();

  const links = await loadParticipantLinks(group.id);

  if (links.length >= MAX_GROUP_PARTICIPANTS) {
    return { status: "limit_reached" };
  }

  const newName = normalizeName(input.name);

  if (links.some((link) => normalizeName(link.name) === newName)) {
    return { status: "duplicate_name" };
  }

  if (
    input.exclusionWith &&
    !links.some((link) => link.id === input.exclusionWith)
  ) {
    return { status: "invalid_exclusion" };
  }

  const newId = new Types.ObjectId();
  const newExclusions: Exclusion[] = input.exclusionWith
    ? [[newId.toString(), input.exclusionWith]]
    : [];
  const assignments = toAssignments(links);
  let changedGiverId: string;

  try {
    ({ changedGiverId } = insertIntoCycle(assignments, newId.toString(), [
      ...group.exclusions,
      ...newExclusions,
    ]));
  } catch (error) {
    if (error instanceof DrawError) {
      return { status: "draw_failed", message: error.message };
    }

    throw error;
  }

  const previousReceiverId = assignments.get(changedGiverId) as string;

  await Participant.create({
    _id: newId,
    groupId: group.id,
    name: input.name,
    receiverId: previousReceiverId,
  });

  const relinked = await Participant.updateOne(
    { _id: changedGiverId, groupId: group.id, receiverId: previousReceiverId },
    { $set: { receiverId: newId } },
  );

  if (relinked.matchedCount !== 1) {
    await Participant.deleteOne({ _id: newId });
    return { status: "conflict" };
  }

  if (newExclusions.length > 0) {
    await Group.updateOne(
      { _id: group.id },
      { $push: { exclusions: { $each: toObjectIdPairs(newExclusions) } } },
    );
  }

  const notified = await notifyDrawChanged(group.id, [changedGiverId], context);

  return { status: "added", notified };
}

export async function removeParticipantFromDraw(
  group: AdminGroup,
  participantId: string,
  context: DrawNotificationContext,
): Promise<RemoveParticipantResult> {
  if (!isValidObjectId(participantId)) {
    return { status: "not_found" };
  }

  await connectToDatabase();

  const links = await loadParticipantLinks(group.id);

  if (!links.some((link) => link.id === participantId)) {
    return { status: "not_found" };
  }

  let removal: ReturnType<typeof removeFromCycle>;

  try {
    removal = removeFromCycle(
      toAssignments(links),
      participantId,
      group.exclusions,
    );
  } catch (error) {
    if (error instanceof DrawError) {
      return { status: "draw_failed", message: error.message };
    }

    throw error;
  }

  const { changedGiverId, warning } = removal;
  const newReceiverId = removal.assignments.get(changedGiverId) as string;

  const relinked = await Participant.updateOne(
    { _id: changedGiverId, groupId: group.id, receiverId: participantId },
    { $set: { receiverId: newReceiverId } },
  );

  if (relinked.matchedCount !== 1) {
    return { status: "conflict" };
  }

  await Participant.deleteOne({ _id: participantId, groupId: group.id });
  await OtpCode.deleteMany({ participantId });

  const remainingExclusions = group.exclusions.filter(
    (pair) => !pair.includes(participantId),
  );

  if (remainingExclusions.length !== group.exclusions.length) {
    await Group.updateOne(
      { _id: group.id },
      { $set: { exclusions: toObjectIdPairs(remainingExclusions) } },
    );
  }

  const notified = await notifyDrawChanged(group.id, [changedGiverId], context);

  return { status: "removed", warning, notified };
}

export async function redrawGroup(
  group: AdminGroup,
  context: DrawNotificationContext,
): Promise<RedrawResult> {
  await connectToDatabase();

  const links = await loadParticipantLinks(group.id);
  let next: Map<string, string>;

  try {
    next = drawCycle(
      links.map((link) => link.id),
      group.exclusions,
    );
  } catch (error) {
    if (error instanceof DrawError) {
      return { status: "draw_failed", message: error.message };
    }

    throw error;
  }

  const changedIds = links
    .filter((link) => link.receiverId !== next.get(link.id))
    .map((link) => link.id);

  await Participant.bulkWrite(
    links.map((link) => ({
      updateOne: {
        filter: { _id: new Types.ObjectId(link.id), groupId: group.id },
        update: {
          $set: { receiverId: new Types.ObjectId(next.get(link.id)) },
        },
      },
    })),
  );

  const notified = await notifyDrawChanged(group.id, changedIds, context);

  return { status: "redrawn", changed: changedIds.length, notified };
}

function relocateOnce(
  assignments: ReadonlyMap<string, string>,
  movedId: string,
  exclusions: readonly Exclusion[],
): Map<string, string> | null {
  try {
    const removal = removeFromCycle(assignments, movedId, exclusions);

    if (removal.warning) {
      return null;
    }

    const { assignments: next } = insertIntoCycle(
      removal.assignments,
      movedId,
      exclusions,
    );

    return next;
  } catch (error) {
    if (error instanceof DrawError) {
      return null;
    }

    throw error;
  }
}

function fixDrawForExclusion(
  assignments: ReadonlyMap<string, string>,
  [firstId, secondId]: Exclusion,
  exclusions: readonly Exclusion[],
): Map<string, string> | null {
  const firstGivesSecond = assignments.get(firstId) === secondId;

  if (!firstGivesSecond && assignments.get(secondId) !== firstId) {
    return new Map(assignments);
  }

  const giverId = firstGivesSecond ? firstId : secondId;
  const receiverId = giverId === firstId ? secondId : firstId;
  const candidates =
    randomInt(0, 2) === 0 ? [giverId, receiverId] : [receiverId, giverId];

  for (const movedId of candidates) {
    const next = relocateOnce(assignments, movedId, exclusions);

    if (next) {
      return next;
    }
  }

  try {
    return drawCycle([...assignments.keys()], exclusions);
  } catch (error) {
    if (error instanceof DrawError) {
      return null;
    }

    throw error;
  }
}

export async function addExclusionPair(
  group: AdminGroup,
  { first, second }: ExclusionPairInput,
  context: DrawNotificationContext,
): Promise<AddExclusionResult> {
  await connectToDatabase();

  const links = await loadParticipantLinks(group.id);
  const ids = new Set(links.map((link) => link.id));

  if (!ids.has(first) || !ids.has(second) || first === second) {
    return { status: "invalid_participant" };
  }

  const pairKey = [first, second].sort().join(":");

  if (
    group.exclusions.some((pair) => [...pair].sort().join(":") === pairKey)
  ) {
    return { status: "duplicate" };
  }

  const pair: Exclusion = [first, second];
  const exclusions = [...group.exclusions, pair];
  const current = toAssignments(links);
  const next = fixDrawForExclusion(current, pair, exclusions);

  if (!next) {
    return { status: "impossible" };
  }

  const changed = links.filter(
    (link) => link.receiverId !== next.get(link.id),
  );

  if (changed.length > 0) {
    const result = await Participant.bulkWrite(
      changed.map((link) => ({
        updateOne: {
          filter: {
            _id: new Types.ObjectId(link.id),
            groupId: group.id,
            receiverId: link.receiverId
              ? new Types.ObjectId(link.receiverId)
              : null,
          },
          update: {
            $set: { receiverId: new Types.ObjectId(next.get(link.id)) },
          },
        },
      })),
    );

    if (result.matchedCount !== changed.length) {
      await Participant.bulkWrite(
        changed.map((link) => ({
          updateOne: {
            filter: {
              _id: new Types.ObjectId(link.id),
              groupId: group.id,
              receiverId: new Types.ObjectId(next.get(link.id)),
            },
            update: {
              $set: {
                receiverId: link.receiverId
                  ? new Types.ObjectId(link.receiverId)
                  : null,
              },
            },
          },
        })),
      );

      return { status: "conflict" };
    }
  }

  await Group.updateOne(
    { _id: group.id },
    { $push: { exclusions: toObjectIdPairs([pair])[0] } },
  );

  const notified = await notifyDrawChanged(
    group.id,
    changed.map((link) => link.id),
    context,
  );

  return { status: "added", changed: changed.length, notified };
}

export async function renameParticipant(
  groupId: string,
  participantId: string,
  name: string,
  now: Date = new Date(),
): Promise<RenameParticipantResult> {
  if (!isValidObjectId(participantId)) {
    return { status: "not_found" };
  }

  await connectToDatabase();

  const participants = await Participant.find({ groupId })
    .select("name claimed pendingClaimUntil")
    .lean();
  const target = participants.find(
    (participant) => participant._id.toString() === participantId,
  );

  if (!target) {
    return { status: "not_found" };
  }

  const reserved =
    target.pendingClaimUntil != null &&
    target.pendingClaimUntil.getTime() > now.getTime();

  if (target.claimed || reserved) {
    return { status: "not_editable" };
  }

  const key = normalizeName(name);

  if (
    participants.some(
      (participant) =>
        participant._id.toString() !== participantId &&
        normalizeName(participant.name) === key,
    )
  ) {
    return { status: "duplicate_name" };
  }

  const result = await Participant.updateOne(
    {
      _id: participantId,
      groupId,
      claimed: false,
      $or: [
        { pendingClaimUntil: null },
        { pendingClaimUntil: { $lte: now } },
      ],
    },
    { $set: { name } },
    { runValidators: true },
  );

  return result.matchedCount === 1
    ? { status: "renamed" }
    : { status: "not_editable" };
}
