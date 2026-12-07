"use server";

import { redirect } from "next/navigation";
import { sendEmail } from "@/lib/email";
import { accessCodeEmail } from "@/lib/email-templates";
import { createOtp, discardOtps, verifyOtp } from "@/lib/otp";
import {
  completeClaim,
  findClaimedParticipantByEmail,
  findGroupBySlug,
  findParticipantInGroup,
  findPendingClaimForEmail,
  findPendingClaimParticipant,
  isEmailUsedByAnotherParticipant,
  releaseReservation,
  reserveParticipant,
  type PublicGroup,
} from "@/lib/participants";
import {
  clearPendingVerification,
  clearSession,
  createSession,
  readPendingVerification,
  setPendingVerification,
  type PendingVerification,
} from "@/lib/session";
import { publicGroupPath } from "@/lib/url";
import { emailSchema, otpCodeSchema } from "@/lib/validation";

export type EntryField = "email" | "code";

export type EntryFormState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      field?: EntryField;
      retryAfterSeconds?: number;
    }
  | { status: "success"; message: string };

const RETURN_CODE_MESSAGE =
  "Se esse e-mail estiver cadastrado neste grupo, enviamos um código. Você pode pedir um novo a cada minuto.";
const EMAIL_FAILURE_MESSAGE =
  "Não conseguimos enviar o e-mail agora. Tente novamente em instantes.";
const NAME_TAKEN_MESSAGE =
  "Esse nome acabou de ser escolhido por outra pessoa.";
const UNEXPECTED_ERROR_MESSAGE =
  "Algo deu errado. Tente novamente em instantes.";
const SLUG_PATTERN = /^[a-z0-9-]{1,80}$/;
const EMAIL_IN_USE_MESSAGE =
  "Cada pessoa precisa de um e-mail diferente. Se você está entrando por outra pessoa, use um e-mail dela ou outro seu.";

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

function error(message: string, field?: EntryField): EntryFormState {
  return field
    ? { status: "error", message, field }
    : { status: "error", message };
}

function rateLimitMessage(seconds: number): string {
  return `Aguarde ${seconds} ${seconds === 1 ? "segundo" : "segundos"} para pedir um novo código.`;
}

async function sendAccessCode(
  group: PublicGroup,
  participantName: string,
  email: string,
  code: string,
): Promise<boolean> {
  try {
    await sendEmail(
      accessCodeEmail({
        to: email,
        groupName: group.name,
        participantName,
        code,
      }),
    );
    return true;
  } catch (sendError) {
    console.error("Failed to send access code", sendError);
    return false;
  }
}

async function loadPendingForGroup(
  slug: string,
): Promise<{ group: PublicGroup; pending: PendingVerification } | null> {
  const [group, pending] = await Promise.all([
    findGroupBySlug(slug),
    readPendingVerification(slug),
  ]);

  if (!group || !pending || pending.groupId !== group.id) {
    return null;
  }

  return { group, pending };
}

async function startClaim(
  slug: string,
  participantId: string,
  rawEmail: string,
): Promise<EntryFormState | null> {
  const parsedEmail = emailSchema.safeParse(rawEmail);

  if (!parsedEmail.success) {
    return error(parsedEmail.error.issues[0].message, "email");
  }

  const email = parsedEmail.data;
  const group = await findGroupBySlug(slug);

  if (!group) {
    return error("Não encontramos esse amigo secreto.");
  }

  const participant = await findParticipantInGroup(group.id, participantId);

  if (!participant) {
    return error("Não encontramos esse nome no grupo.");
  }

  if (participant.claimed) {
    return error(
      "Esse nome já foi escolhido. Se for você, use o botão \"Já escolhi meu nome\".",
    );
  }

  if (await isEmailUsedByAnotherParticipant(group.id, participant.id, email)) {
    return error(EMAIL_IN_USE_MESSAGE, "email");
  }

  const pending = await readPendingVerification(slug);
  const ownsReservation =
    pending?.purpose === "claim" &&
    pending.groupId === group.id &&
    pending.participantId === participant.id;

  if (!(await reserveParticipant(group.id, participant.id, ownsReservation))) {
    return error(NAME_TAKEN_MESSAGE);
  }

  const otp = await createOtp(participant.id, email);

  if (otp.status === "rate_limited") {
    return error(rateLimitMessage(otp.retryAfterSeconds));
  }

  if (!(await sendAccessCode(group, participant.name, email, otp.code))) {
    await discardOtps(participant.id);

    if (!ownsReservation) {
      await releaseReservation(group.id, participant.id);
    }

    return error(EMAIL_FAILURE_MESSAGE);
  }

  await setPendingVerification(slug, {
    groupId: group.id,
    participantId: participant.id,
    email,
    purpose: "claim",
  });

  return null;
}

export async function requestClaimCodeAction(
  slug: string,
  participantId: string,
  _previousState: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  let result: EntryFormState | null;

  try {
    result = await startClaim(slug, participantId, readText(formData, "email"));
  } catch (unexpectedError) {
    console.error("Failed to request claim code", unexpectedError);
    return error(UNEXPECTED_ERROR_MESSAGE);
  }

  if (result) {
    return result;
  }

  redirect(`${publicGroupPath(slug)}/verificar`);
}

type ReturnOutcome = EntryFormState | "code_sent" | "claim_pending";

async function startReturn(
  slug: string,
  rawEmail: string,
): Promise<ReturnOutcome> {
  const parsedEmail = emailSchema.safeParse(rawEmail);

  if (!parsedEmail.success) {
    return error(parsedEmail.error.issues[0].message, "email");
  }

  const email = parsedEmail.data;
  const group = await findGroupBySlug(slug);

  if (!group) {
    return error("Não encontramos esse amigo secreto.");
  }

  const pending = await readPendingVerification(slug);

  if (await findPendingClaimForEmail(group.id, pending, email)) {
    return "claim_pending";
  }

  const participant = await findClaimedParticipantByEmail(group.id, email);

  if (participant) {
    const otp = await createOtp(participant.id, email);

    if (
      otp.status === "created" &&
      !(await sendAccessCode(group, participant.name, email, otp.code))
    ) {
      await discardOtps(participant.id);
      return error(EMAIL_FAILURE_MESSAGE);
    }
  }

  await setPendingVerification(slug, {
    groupId: group.id,
    participantId: participant?.id ?? null,
    email,
    purpose: "return",
  });

  return "code_sent";
}

export async function requestReturnCodeAction(
  slug: string,
  _previousState: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  let result: ReturnOutcome;

  try {
    result = await startReturn(slug, readText(formData, "email"));
  } catch (unexpectedError) {
    console.error("Failed to request return code", unexpectedError);
    return error(UNEXPECTED_ERROR_MESSAGE);
  }

  if (result === "claim_pending") {
    redirect(`${publicGroupPath(slug)}/verificar?continuar=1`);
  }

  if (result !== "code_sent") {
    return result;
  }

  redirect(`${publicGroupPath(slug)}/verificar`);
}

async function checkCode(
  slug: string,
  rawCode: string,
): Promise<EntryFormState | null> {
  const loaded = await loadPendingForGroup(slug);

  if (!loaded) {
    return error("Seu pedido de código expirou. Comece de novo.");
  }

  const { group, pending } = loaded;
  const parsedCode = otpCodeSchema.safeParse(rawCode);

  if (!parsedCode.success) {
    return error(parsedCode.error.issues[0].message, "code");
  }

  if (!pending.participantId) {
    return error("Código incorreto ou expirado.", "code");
  }

  const result = await verifyOtp(pending.participantId, parsedCode.data);

  if (result.status === "expired") {
    return error("O código expirou. Peça um novo código.", "code");
  }

  if (result.status === "locked") {
    return error("Você errou o código 5 vezes. Peça um novo código.", "code");
  }

  if (result.status === "invalid") {
    return error(
      `Código incorreto. ${result.remainingAttempts === 1 ? "Resta 1 tentativa" : `Restam ${result.remainingAttempts} tentativas`}.`,
      "code",
    );
  }

  if (result.email !== pending.email) {
    return error("Código incorreto ou expirado.", "code");
  }

  let sessionVersion: number;

  if (pending.purpose === "claim") {
    const claim = await completeClaim(
      group.id,
      pending.participantId,
      pending.email,
    );

    if (claim.status === "taken") {
      return error(NAME_TAKEN_MESSAGE);
    }

    if (claim.status === "email_in_use") {
      return error(EMAIL_IN_USE_MESSAGE);
    }

    sessionVersion = claim.sessionVersion;
  } else {
    const participant = await findParticipantInGroup(
      group.id,
      pending.participantId,
    );

    if (!participant?.claimed || participant.email !== pending.email) {
      return error("Código incorreto ou expirado.", "code");
    }

    sessionVersion = participant.sessionVersion;
  }

  await createSession(slug, {
    participantId: pending.participantId,
    groupId: group.id,
    version: sessionVersion,
  });
  await clearPendingVerification(slug);

  return null;
}

export async function verifyCodeAction(
  slug: string,
  _previousState: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  let result: EntryFormState | null;

  try {
    result = await checkCode(slug, readText(formData, "code"));
  } catch (unexpectedError) {
    console.error("Failed to verify code", unexpectedError);
    return error(UNEXPECTED_ERROR_MESSAGE);
  }

  if (result) {
    return result;
  }

  redirect(`${publicGroupPath(slug)}/minha-area`);
}

async function resendCode(slug: string): Promise<EntryFormState> {
  const loaded = await loadPendingForGroup(slug);

  if (!loaded) {
    return error("Seu pedido de código expirou. Comece de novo.");
  }

  const { group, pending } = loaded;

  if (pending.purpose === "return") {
    if (pending.participantId) {
      const participant = await findParticipantInGroup(
        group.id,
        pending.participantId,
      );

      if (participant?.claimed && participant.email === pending.email) {
        const otp = await createOtp(participant.id, pending.email);

        if (
          otp.status === "created" &&
          !(await sendAccessCode(group, participant.name, pending.email, otp.code))
        ) {
          return error(EMAIL_FAILURE_MESSAGE);
        }
      }
    }

    await setPendingVerification(slug, pending);

    return { status: "success", message: RETURN_CODE_MESSAGE };
  }

  if (!pending.participantId) {
    return error("Seu pedido de código expirou. Comece de novo.");
  }

  const participant = await findParticipantInGroup(
    group.id,
    pending.participantId,
  );

  if (
    !participant ||
    !(await reserveParticipant(group.id, participant.id, true))
  ) {
    return error(NAME_TAKEN_MESSAGE);
  }

  const otp = await createOtp(participant.id, pending.email);

  if (otp.status === "rate_limited") {
    return {
      status: "error",
      message: rateLimitMessage(otp.retryAfterSeconds),
      retryAfterSeconds: otp.retryAfterSeconds,
    };
  }

  if (!(await sendAccessCode(group, participant.name, pending.email, otp.code))) {
    return error(EMAIL_FAILURE_MESSAGE);
  }

  await setPendingVerification(slug, pending);

  return { status: "success", message: "Enviamos um novo código." };
}

export async function resendCodeAction(slug: string): Promise<EntryFormState> {
  try {
    return await resendCode(slug);
  } catch (unexpectedError) {
    console.error("Failed to resend code", unexpectedError);
    return error(UNEXPECTED_ERROR_MESSAGE);
  }
}

export async function cancelPendingClaimAction(slug: string): Promise<void> {
  if (!SLUG_PATTERN.test(slug)) {
    redirect("/");
  }

  try {
    const loaded = await loadPendingForGroup(slug);
    const participant = loaded
      ? await findPendingClaimParticipant(loaded.group.id, loaded.pending)
      : null;

    if (loaded && participant) {
      await discardOtps(participant.id);
      await releaseReservation(loaded.group.id, participant.id);
    }

    await clearPendingVerification(slug);
  } catch (unexpectedError) {
    console.error("Failed to cancel pending claim", unexpectedError);
  }

  redirect(publicGroupPath(slug));
}

export async function signOutAction(slug: string): Promise<void> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) {
    redirect("/");
  }

  await clearSession(slug);
  redirect(publicGroupPath(slug));
}
