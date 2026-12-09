import { Schema, model, models, type Model, type Types } from "mongoose";

export const MAX_WISHES = 5;

export type WishType = "link" | "text";

export interface Wish {
  _id: Types.ObjectId;
  type: WishType;
  url?: string;
  title: string;
  image?: string;
  price?: string;
  note?: string;
  createdAt: Date;
}

export interface ParticipantAttributes {
  groupId: Types.ObjectId;
  name: string;
  claimed: boolean;
  pendingClaimUntil: Date | null;
  email: string | null;
  receiverId: Types.ObjectId | null;
  wishes: Wish[];
  notifiedFirstWish: boolean;
  sessionVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const wishSchema = new Schema<Wish>(
  {
    type: {
      type: String,
      enum: ["link", "text"],
      required: true,
    },
    url: {
      type: String,
      trim: true,
      maxlength: 2048,
      required(this: Wish) {
        return this.type === "link";
      },
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    image: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    price: {
      type: String,
      trim: true,
      maxlength: 60,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const participantSchema = new Schema<ParticipantAttributes>(
  {
    groupId: {
      type: Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    claimed: {
      type: Boolean,
      default: false,
    },
    pendingClaimUntil: {
      type: Date,
      default: null,
    },
    email: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    receiverId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      default: null,
      index: true,
    },
    wishes: {
      type: [wishSchema],
      default: [],
      validate: {
        validator: (wishes: Wish[]) => wishes.length <= MAX_WISHES,
        message: `A participant can have at most ${MAX_WISHES} wishes`,
      },
    },
    notifiedFirstWish: {
      type: Boolean,
      default: false,
    },
    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

participantSchema.index(
  { groupId: 1, email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } },
);

export const Participant: Model<ParticipantAttributes> =
  (models.Participant as Model<ParticipantAttributes> | undefined) ??
  model<ParticipantAttributes>("Participant", participantSchema);
