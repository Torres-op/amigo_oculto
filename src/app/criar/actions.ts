"use server";

import { DrawError } from "@/lib/draw";
import { createGroupWithDraw } from "@/lib/groups";
import { adminPath, getAppUrl, publicGroupPath } from "@/lib/url";
import {
  createGroupSchema,
  toFieldErrors,
  type CreateGroupField,
  type FieldErrors,
} from "@/lib/validation";

const CREATE_GROUP_FIELDS: readonly CreateGroupField[] = [
  "name",
  "eventDate",
  "budget",
  "participants",
  "exclusions",
];

export type CreateGroupState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors: FieldErrors<CreateGroupField>;
    }
  | {
      status: "success";
      groupName: string;
      publicUrl: string;
      adminUrl: string;
    };

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

function readJson(formData: FormData, key: string): unknown {
  try {
    return JSON.parse(readText(formData, key));
  } catch {
    return null;
  }
}

export async function createGroupAction(
  _previousState: CreateGroupState,
  formData: FormData,
): Promise<CreateGroupState> {
  const parsed = createGroupSchema.safeParse({
    name: readText(formData, "name"),
    eventDate: readText(formData, "eventDate"),
    budget: readText(formData, "budget"),
    participants: readJson(formData, "participants"),
    exclusions: readJson(formData, "exclusions"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revise os campos destacados.",
      fieldErrors: toFieldErrors(parsed.error, CREATE_GROUP_FIELDS),
    };
  }

  try {
    const group = await createGroupWithDraw(parsed.data);
    const appUrl = await getAppUrl();

    return {
      status: "success",
      groupName: group.name,
      publicUrl: `${appUrl}${publicGroupPath(group.slug)}`,
      adminUrl: `${appUrl}${adminPath(group.adminToken)}`,
    };
  } catch (error) {
    if (error instanceof DrawError) {
      return {
        status: "error",
        message: error.message,
        fieldErrors: { exclusions: error.message },
      };
    }

    console.error("Failed to create group", error);

    return {
      status: "error",
      message:
        "Não foi possível criar o amigo secreto agora. Tente novamente em instantes.",
      fieldErrors: {},
    };
  }
}
