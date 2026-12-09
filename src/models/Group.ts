import { Schema, model, models, type Model, type Types } from "mongoose";

export interface GroupAttributes {
  slug: string;
  name: string;
  eventDate: Date | null;
  budget: string | null;
  adminTokenHash: string;
  exclusions: Types.ObjectId[][];
  createdAt: Date;
  updatedAt: Date;
}

function isValidExclusionList(pairs: Types.ObjectId[][]): boolean {
  return pairs.every(
    (pair) => pair.length === 2 && !pair[0].equals(pair[1]),
  );
}

const groupSchema = new Schema<GroupAttributes>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    eventDate: {
      type: Date,
      default: null,
    },
    budget: {
      type: String,
      default: null,
      trim: true,
      maxlength: 60,
    },
    adminTokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    exclusions: {
      type: [[Schema.Types.ObjectId]],
      default: [],
      validate: {
        validator: isValidExclusionList,
        message: "Each exclusion must contain two different participants",
      },
    },
  },
  { timestamps: true },
);

export const Group: Model<GroupAttributes> =
  (models.Group as Model<GroupAttributes> | undefined) ??
  model<GroupAttributes>("Group", groupSchema);
