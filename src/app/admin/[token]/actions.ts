"use server";

import { refresh } from "next/cache";
import {
  addParticipantToDraw,
  findGroupByAdminToken,
  redrawGroup,
  releaseParticipant,
  releaseParticipantReservation,
  removeParticipantFromDraw,
  updateGroupDetails,
  type AdminGroup,
  type DrawNotificationContext,
} from "@/lib/admin";
import { getAppUrl, publicGroupPath } from "@/lib/url";
import { addParticipantSchema, groupDetailsSchema } from "@/lib/validation";

export type AdminFormState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string }
  | { status: "warning"; message: string };

const INVALID_LINK_MESSAGE =
  "Este link de organizador não é válido. Confira se copiou o endereço inteiro.";
const UNEXPECTED_ERROR_MESSAGE =
  "Algo deu errado. Tente novamente em instantes.";
const CONFLICT_MESSAGE =
  "O sorteio mudou enquanto você fazia essa ação. Atualize a página e tente de novo.";

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

function error(message: string): AdminFormState {
  return { status: "error", message };
}

function notifiedMessage(count: number): string {
  if (count === 0) {
    return "";
  }

  return count === 1
    ? " Avisamos por e-mail 1 pessoa que mudou de amigo secreto."
    : ` Avisamos por e-mail ${count} pessoas que mudaram de amigo secreto.`;
}

async function notificationContext(
  group: AdminGroup,
): Promise<DrawNotificationContext> {
  const appUrl = await getAppUrl();

  return {
    groupName: group.name,
    myAreaUrl: `${appUrl}${publicGroupPath(group.slug)}/minha-area`,
  };
}

async function withAdminGroup(
  token: string,
  label: string,
  run: (group: AdminGroup) => Promise<AdminFormState>,
): Promise<AdminFormState> {
  try {
    const group = await findGroupByAdminToken(token);

    if (!group) {
      return error(INVALID_LINK_MESSAGE);
    }

    const result = await run(group);

    refresh();

    return result;
  } catch (unexpectedError) {
    console.error(`Failed to ${label}`, unexpectedError);
    return error(UNEXPECTED_ERROR_MESSAGE);
  }
}

export async function updateGroupDetailsAction(
  token: string,
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  return withAdminGroup(token, "update group details", async (group) => {
    const parsed = groupDetailsSchema.safeParse({
      name: group.name,
      eventDate: "",
      budget: readText(formData, "budget"),
    });

    if (!parsed.success) {
      return error(parsed.error.issues[0].message);
    }

    await updateGroupDetails(group.id, parsed.data);

    return { status: "success", message: "Valor sugerido atualizado." };
  });
}

export async function releaseParticipantAction(
  token: string,
  participantId: string,
): Promise<AdminFormState> {
  return withAdminGroup(token, "release participant", async (group) => {
    if (!(await releaseParticipant(group.id, participantId))) {
      return error("Essa pessoa ainda não entrou ou já foi liberada.");
    }

    return {
      status: "success",
      message: "Nome liberado. Ele voltou para a lista do link público.",
    };
  });
}

export async function releaseReservationAction(
  token: string,
  participantId: string,
): Promise<AdminFormState> {
  return withAdminGroup(token, "release reservation", async (group) => {
    if (!(await releaseParticipantReservation(group.id, participantId))) {
      return error(
        "Essa reserva já terminou ou a pessoa já entrou. Atualize a página.",
      );
    }

    return {
      status: "success",
      message: "Reserva liberada. O nome voltou para a lista do link público.",
    };
  });
}

export async function addParticipantAction(
  token: string,
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  return withAdminGroup(token, "add participant", async (group) => {
    const parsed = addParticipantSchema.safeParse({
      name: readText(formData, "name"),
      exclusionWith: readText(formData, "exclusionWith"),
    });

    if (!parsed.success) {
      return error(parsed.error.issues[0].message);
    }

    const result = await addParticipantToDraw(
      group,
      parsed.data,
      await notificationContext(group),
    );

    switch (result.status) {
      case "added":
        return {
          status: "success",
          message: `${parsed.data.name} entrou no sorteio.${notifiedMessage(result.notified)}`,
        };
      case "duplicate_name":
        return error(
          "Já existe alguém com esse nome. Use um sobrenome ou apelido para diferenciar.",
        );
      case "invalid_exclusion":
        return error("A pessoa escolhida para o par proibido não está no grupo.");
      case "limit_reached":
        return error("O grupo chegou ao limite de participantes.");
      case "draw_failed":
        return error(result.message);
      case "conflict":
        return error(CONFLICT_MESSAGE);
    }
  });
}

export async function removeParticipantAction(
  token: string,
  participantId: string,
): Promise<AdminFormState> {
  return withAdminGroup(token, "remove participant", async (group) => {
    const result = await removeParticipantFromDraw(
      group,
      participantId,
      await notificationContext(group),
    );

    switch (result.status) {
      case "removed":
        return result.warning
          ? {
              status: "warning",
              message: `${result.warning}${notifiedMessage(result.notified)}`,
            }
          : {
              status: "success",
              message: `Participante removido.${notifiedMessage(result.notified)}`,
            };
      case "not_found":
        return error("Essa pessoa não está mais no grupo. Atualize a página.");
      case "draw_failed":
        return error(result.message);
      case "conflict":
        return error(CONFLICT_MESSAGE);
    }
  });
}

export async function redrawAction(token: string): Promise<AdminFormState> {
  return withAdminGroup(token, "redraw group", async (group) => {
    const result = await redrawGroup(group, await notificationContext(group));

    if (result.status === "draw_failed") {
      return error(result.message);
    }

    return {
      status: "success",
      message: `Sorteio refeito.${notifiedMessage(result.notified)}`,
    };
  });
}
