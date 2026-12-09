"use server";

import { RedirectType, redirect } from "next/navigation";
import { FAMILY_GROUP_NAME } from "@/lib/brand";
import { DrawError } from "@/lib/draw";
import { sendEmail } from "@/lib/email";
import { organizerLinkEmail } from "@/lib/email-templates";
import { createGroupWithDraw, type CreatedGroup } from "@/lib/groups";
import { adminPath, getAppUrl, publicGroupPath } from "@/lib/url";
import {
  MIN_GROUP_PARTICIPANTS,
  createGroupSchema,
  organizerEmailSchema,
  toFieldErrors,
  type CreateGroupField,
  type FieldErrors,
} from "@/lib/validation";

export type CreateGroupFormField = CreateGroupField | "organizerEmail";

const CREATE_GROUP_FIELDS: readonly CreateGroupFormField[] = [
  "participants",
  "exclusions",
  "budget",
  "organizerEmail",
];

const FIELD_SUMMARIES: Partial<Record<CreateGroupFormField, string>> = {
  participants: "Confira os participantes",
  exclusions: "Confira quem não pode se tirar",
  budget: "Confira o valor do presente",
  organizerEmail: "Confira o seu e-mail",
};

export type CreateGroupState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors: FieldErrors<CreateGroupFormField>;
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
  fieldErrors: FieldErrors<CreateGroupFormField>,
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

async function sendOrganizerLink(
  to: string,
  created: CreatedGroup,
): Promise<boolean> {
  try {
    const appUrl = await getAppUrl();

    await sendEmail(
      organizerLinkEmail({
        to,
        groupName: created.name,
        adminUrl: `${appUrl}${adminPath(created.adminToken)}`,
        publicUrl: `${appUrl}${publicGroupPath(created.slug)}`,
      }),
    );

    return true;
  } catch (error) {
    console.error("Failed to send organizer link email", error);
    return false;
  }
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
  const organizerEmail = organizerEmailSchema.safeParse(
    readText(formData, "organizerEmail"),
  );

  if (!parsed.success || !organizerEmail.success) {
    const fieldErrors: FieldErrors<CreateGroupFormField> = parsed.success
      ? {}
      : toFieldErrors(parsed.error, CREATE_GROUP_FIELDS);

    if (!organizerEmail.success) {
      fieldErrors.organizerEmail = organizerEmail.error.issues[0].message;
    }

    return {
      status: "error",
      message: errorSummary(fieldErrors, participants),
      fieldErrors,
    };
  }

  let created: CreatedGroup;

  try {
    created = await createGroupWithDraw(parsed.data);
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

  const emailSent = organizerEmail.data
    ? await sendOrganizerLink(organizerEmail.data, created)
    : false;

  redirect(
    `${adminPath(created.adminToken)}?novo=1${emailSent ? "&email=1" : ""}`,
    RedirectType.replace,
  );
}
