"use server";

import { refresh } from "next/cache";
import { getCurrentParticipant } from "@/lib/participants";
import { getAppUrl, publicGroupPath } from "@/lib/url";
import { wishInputSchema, wishUpdateSchema } from "@/lib/validation";
import {
  addWish,
  notifyFirstWish,
  removeWish,
  updateWish,
  type ParticipantRef,
} from "@/lib/wishes";
import { MAX_WISHES } from "@/models/Participant";

export type WishFormState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

const SESSION_EXPIRED_MESSAGE =
  "Sua sessão expirou. Entre de novo pelo link do grupo.";
const UNEXPECTED_ERROR_MESSAGE =
  "Algo deu errado. Tente novamente em instantes.";
const WISH_NOT_FOUND_MESSAGE =
  "Esse desejo não existe mais. Atualize a página.";

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

function error(message: string): WishFormState {
  return { status: "error", message };
}

async function requireParticipant(slug: string) {
  const current = await getCurrentParticipant(slug);

  if (!current) {
    return null;
  }

  const ref: ParticipantRef = {
    groupId: current.group.id,
    participantId: current.participant.id,
  };

  return { current, ref };
}

export async function addWishAction(
  slug: string,
  _previousState: WishFormState,
  formData: FormData,
): Promise<WishFormState> {
  try {
    const session = await requireParticipant(slug);

    if (!session) {
      return error(SESSION_EXPIRED_MESSAGE);
    }

    const parsed = wishInputSchema.safeParse({
      type: readText(formData, "type"),
      url: readText(formData, "url"),
      title: readText(formData, "title"),
      image: readText(formData, "image"),
      price: readText(formData, "price"),
      note: readText(formData, "note"),
    });

    if (!parsed.success) {
      return error(parsed.error.issues[0].message);
    }

    if ((await addWish(session.ref, parsed.data)) === "limit_reached") {
      return error(`Você pode ter no máximo ${MAX_WISHES} desejos na lista.`);
    }

    const appUrl = await getAppUrl();
    const groupPath = publicGroupPath(session.current.group.slug);

    await notifyFirstWish({
      ...session.ref,
      groupName: session.current.group.name,
      myAreaUrl: `${appUrl}${groupPath}/minha-area`,
    });

    refresh();

    return { status: "success", message: "Desejo adicionado!" };
  } catch (unexpectedError) {
    console.error("Failed to add wish", unexpectedError);
    return error(UNEXPECTED_ERROR_MESSAGE);
  }
}

export async function updateWishAction(
  slug: string,
  wishId: string,
  _previousState: WishFormState,
  formData: FormData,
): Promise<WishFormState> {
  try {
    const session = await requireParticipant(slug);

    if (!session) {
      return error(SESSION_EXPIRED_MESSAGE);
    }

    const parsed = wishUpdateSchema.safeParse({
      title: readText(formData, "title"),
      note: readText(formData, "note"),
    });

    if (!parsed.success) {
      return error(parsed.error.issues[0].message);
    }

    if ((await updateWish(session.ref, wishId, parsed.data)) === "not_found") {
      return error(WISH_NOT_FOUND_MESSAGE);
    }

    refresh();

    return { status: "success", message: "Desejo atualizado!" };
  } catch (unexpectedError) {
    console.error("Failed to update wish", unexpectedError);
    return error(UNEXPECTED_ERROR_MESSAGE);
  }
}

export async function removeWishAction(
  slug: string,
  wishId: string,
): Promise<WishFormState> {
  try {
    const session = await requireParticipant(slug);

    if (!session) {
      return error(SESSION_EXPIRED_MESSAGE);
    }

    if ((await removeWish(session.ref, wishId)) === "not_found") {
      return error(WISH_NOT_FOUND_MESSAGE);
    }

    refresh();

    return { status: "success", message: "Desejo removido." };
  } catch (unexpectedError) {
    console.error("Failed to remove wish", unexpectedError);
    return error(UNEXPECTED_ERROR_MESSAGE);
  }
}
