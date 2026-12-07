"use server";

import { FAMILY_GROUP_NAME } from "@/lib/brand";
import { DrawError } from "@/lib/draw";
import { createGroupWithDraw } from "@/lib/groups";
import { adminPath, getAppUrl, publicGroupPath } from "@/lib/url";
import {
  MIN_GROUP_PARTICIPANTS,
  createGroupSchema,
  toFieldErrors,
  type CreateGroupField,
  type FieldErrors,
} from "@/lib/validation";

const CREATE_GROUP_FIELDS: readonly CreateGroupField[] = [
  "participants",
  "exclusions",
  "budget",
];

const FIELD_SUMMARIES: Partial<Record<CreateGroupField, string>> = {
  participants: "Confira os participantes",
  exclusions: "Confira quem não pode se tirar",
  budget: "Confira o valor do presente",
};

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

function lowerFirst(text: string): string {
  return text.charAt(0).toLocaleLowerCase("pt-BR") + text.slice(1);
}

function errorSummary(
  fieldErrors: FieldErrors<CreateGroupField>,
  participants: unknown,
): string {
  const field = CREATE_GROUP_FIELDS.find((item) => fieldErrors[item]);

  if (!field) {
    return "Não foi possível criar o amigo secreto. Confira os dados e tente de novo.";
  }

  if (
    field === "participants" &&
    Array.isArray(participants) &&
    participants.length < MIN_GROUP_PARTICIPANTS
  ) {
    return `Faltam participantes: adicione pelo menos ${MIN_GROUP_PARTICIPANTS}.`;
  }

  return `${FIELD_SUMMARIES[field] ?? "Confira os dados"}: ${lowerFirst(fieldErrors[field] ?? "")}`;
}

export async function createGroupAction(
  _previousState: CreateGroupState,
  formData: FormData,
): Promise<CreateGroupState> {
  const participants = readJson(formData, "participants");
  const parsed = createGroupSchema.safeParse({
    name: FAMILY_GROUP_NAME,
    eventDate: "",
    budget: readText(formData, "budget"),
    participants,
    exclusions: readJson(formData, "exclusions"),
  });

  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error, CREATE_GROUP_FIELDS);

    return {
      status: "error",
      message: errorSummary(fieldErrors, participants),
      fieldErrors,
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
