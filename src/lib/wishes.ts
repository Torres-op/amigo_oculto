import { connectToDatabase } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { firstWishEmail } from "@/lib/email-templates";
import { isValidObjectId } from "@/lib/participants";
import type { WishInput, WishUpdate } from "@/lib/validation";
import { MAX_WISHES, Participant, type Wish } from "@/models/Participant";

export interface WishView {
  id: string;
  type: "link" | "text";
  url: string | null;
  title: string;
  image: string | null;
  price: string | null;
  note: string | null;
}

export interface ReceiverView {
  name: string;
  wishes: WishView[];
}

export type AddWishResult = "added" | "limit_reached";

export type ChangeWishResult = "changed" | "not_found";

export interface ParticipantRef {
  groupId: string;
  participantId: string;
}

export function toWishView(wish: Wish): WishView {
  return {
    id: wish._id.toString(),
    type: wish.type,
    url: wish.url ?? null,
    title: wish.title,
    image: wish.image ?? null,
    price: wish.price ?? null,
    note: wish.note ?? null,
  };
}

export async function getReceiverView(
  groupId: string,
  receiverId: string,
): Promise<ReceiverView | null> {
  await connectToDatabase();

  const receiver = await Participant.findOne({ _id: receiverId, groupId })
    .select("name wishes")
    .lean();

  if (!receiver) {
    return null;
  }

  return {
    name: receiver.name,
    wishes: receiver.wishes.map(toWishView),
  };
}

export async function addWish(
  { groupId, participantId }: ParticipantRef,
  input: WishInput,
): Promise<AddWishResult> {
  await connectToDatabase();

  const wish =
    input.type === "link"
      ? {
          type: input.type,
          url: input.url,
          title: input.title,
          image: input.image ?? undefined,
          price: input.price ?? undefined,
          note: input.note ?? undefined,
        }
      : {
          type: input.type,
          title: input.title,
          note: input.note ?? undefined,
        };

  const result = await Participant.updateOne(
    {
      _id: participantId,
      groupId,
      claimed: true,
      [`wishes.${MAX_WISHES - 1}`]: { $exists: false },
    },
    { $push: { wishes: { ...wish, createdAt: new Date() } } },
    { runValidators: true },
  );

  return result.matchedCount === 1 ? "added" : "limit_reached";
}

export async function updateWish(
  { groupId, participantId }: ParticipantRef,
  wishId: string,
  update: WishUpdate,
): Promise<ChangeWishResult> {
  if (!isValidObjectId(wishId)) {
    return "not_found";
  }

  await connectToDatabase();

  const result = await Participant.updateOne(
    { _id: participantId, groupId, claimed: true, "wishes._id": wishId },
    update.note
      ? {
          $set: {
            "wishes.$.title": update.title,
            "wishes.$.note": update.note,
          },
        }
      : {
          $set: { "wishes.$.title": update.title },
          $unset: { "wishes.$.note": "" },
        },
    { runValidators: true },
  );

  return result.matchedCount === 1 ? "changed" : "not_found";
}

export async function removeWish(
  { groupId, participantId }: ParticipantRef,
  wishId: string,
): Promise<ChangeWishResult> {
  if (!isValidObjectId(wishId)) {
    return "not_found";
  }

  await connectToDatabase();

  const result = await Participant.updateOne(
    { _id: participantId, groupId, claimed: true, "wishes._id": wishId },
    { $pull: { wishes: { _id: wishId } } },
  );

  return result.matchedCount === 1 ? "changed" : "not_found";
}

interface FirstWishNotification extends ParticipantRef {
  groupName: string;
  myAreaUrl: string;
}

export async function notifyFirstWish({
  groupId,
  participantId,
  groupName,
  myAreaUrl,
}: FirstWishNotification): Promise<boolean> {
  await connectToDatabase();

  const giver = await Participant.findOne({
    groupId,
    receiverId: participantId,
    claimed: true,
    email: { $type: "string" },
  })
    .select("name email")
    .lean();

  if (!giver?.email) {
    return false;
  }

  const receiver = await Participant.findOneAndUpdate(
    { _id: participantId, groupId, notifiedFirstWish: false },
    { $set: { notifiedFirstWish: true } },
    { projection: { name: 1 } },
  ).lean();

  if (!receiver) {
    return false;
  }

  try {
    await sendEmail(
      firstWishEmail({
        to: giver.email,
        groupName,
        giverName: giver.name,
        receiverName: receiver.name,
        myAreaUrl,
      }),
    );
    return true;
  } catch (error) {
    console.error("Failed to send first wish notification", error);
    await Participant.updateOne(
      { _id: participantId },
      { $set: { notifiedFirstWish: false } },
    );
    return false;
  }
}
