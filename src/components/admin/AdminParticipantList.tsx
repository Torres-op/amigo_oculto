"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  releaseParticipantAction,
  releaseReservationAction,
  removeParticipantAction,
  renameParticipantAction,
  type AdminFormState,
} from "@/app/admin/[token]/actions";
import { FieldError } from "@/components/FieldError";
import { FormMessage } from "@/components/FormMessage";
import type { AdminParticipant } from "@/lib/admin";
import { Spinner } from "@/components/Spinner";
import { MAX_PARTICIPANT_NAME_LENGTH } from "@/lib/validation";

interface AdminParticipantListProps {
  token: string;
  participants: AdminParticipant[];
  minParticipants: number;
}

type ConfirmationKind = "release" | "reservation" | "remove";

type ActionKind = ConfirmationKind | "rename";

type PendingConfirmation = {
  participantId: string;
  kind: ActionKind;
} | null;

type FocusRequest =
  | "confirmation"
  | "rename"
  | "result"
  | { trigger: string }
  | null;

const CHIP_BASE =
  "inline-flex shrink-0 items-center gap-1 rounded-full border-2 py-0.5 pr-2.5 pl-1.5 text-[0.9375rem] font-semibold";

function StatusChip({ participant }: { participant: AdminParticipant }) {
  if (participant.claimed) {
    return (
      <span className={`${CHIP_BASE} border-holly bg-holly text-snow`}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4 shrink-0"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        Entrou
      </span>
    );
  }

  if (participant.reservationActive) {
    return (
      <span className={`${CHIP_BASE} border-tinsel-ink bg-biscuit text-ink`}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4 shrink-0"
        >
          <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
          <path d="m4.5 7 7.5 6 7.5-6" />
        </svg>
        Confirmando
      </span>
    );
  }

  return (
    <span
      className={`${CHIP_BASE} border-dashed border-holly text-holly-deep`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </svg>
      Aguardando
    </span>
  );
}

function confirmationText(kind: ConfirmationKind, name: string): string {
  switch (kind) {
    case "release":
      return `Liberar o nome de ${name}? O e-mail e a lista de desejos de ${name} são apagados e ${name} vai precisar escolher o nome de novo. O sorteio não muda.`;
    case "reservation":
      return `Liberar a reserva de ${name}? Alguém começou a confirmar esse nome e ainda não terminou. O código enviado deixa de valer e o nome volta para a lista do link público.`;
    case "remove":
      return `Remover ${name} do grupo? Quem tirou essa pessoa vai receber outro amigo secreto e será avisado por e-mail.`;
  }
}

const CONFIRM_LABELS: Record<ConfirmationKind, string> = {
  release: "Sim, liberar nome",
  reservation: "Sim, liberar reserva",
  remove: "Sim, remover",
};

function triggerKey(participantId: string, kind: ActionKind): string {
  return `${participantId}:${kind}`;
}

export function AdminParticipantList({
  token,
  participants,
  minParticipants,
}: AdminParticipantListProps) {
  const [result, setResult] = useState<AdminFormState>({ status: "idle" });
  const [confirmation, setConfirmation] = useState<PendingConfirmation>(null);
  const [isPending, startTransition] = useTransition();
  const triggersRef = useRef(new Map<string, HTMLButtonElement>());
  const confirmationRef = useRef<HTMLDivElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const [draftName, setDraftName] = useState("");
  const [renameError, setRenameError] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  const focusRequestRef = useRef<FocusRequest>(null);
  const canRemove = participants.length > minParticipants;
  const joined = participants.filter((participant) => participant.claimed).length;

  useEffect(() => {
    const request = focusRequestRef.current;

    if (!request) {
      return;
    }

    focusRequestRef.current = null;

    if (request === "confirmation") {
      confirmationRef.current?.focus();
    } else if (request === "rename") {
      renameInputRef.current?.focus();
    } else if (request === "result") {
      resultRef.current?.focus();
    } else {
      triggersRef.current.get(request.trigger)?.focus();
    }
  }, [confirmation, result, renameError]);

  function registerTrigger(key: string) {
    return (node: HTMLButtonElement | null) => {
      if (node) {
        triggersRef.current.set(key, node);
      } else {
        triggersRef.current.delete(key);
      }
    };
  }

  function confirm(participantId: string, kind: ConfirmationKind) {
    focusRequestRef.current = "confirmation";
    setResult({ status: "idle" });
    setConfirmation({ participantId, kind });
  }

  function startRename(participant: AdminParticipant) {
    focusRequestRef.current = "rename";
    setResult({ status: "idle" });
    setDraftName(participant.name);
    setRenameError("");
    setConfirmation({ participantId: participant.id, kind: "rename" });
  }

  function submitRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!confirmation) {
      return;
    }

    const { participantId } = confirmation;

    startTransition(async () => {
      const response = await renameParticipantAction(
        token,
        participantId,
        draftName,
      );

      if (response.status === "error") {
        focusRequestRef.current = "rename";
        setRenameError(response.message);
        return;
      }

      focusRequestRef.current = "result";
      setResult(response);
      setConfirmation(null);
    });
  }

  function handleRenameKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape" && !isPending) {
      event.preventDefault();
      cancel();
    }
  }

  function cancel() {
    if (confirmation) {
      focusRequestRef.current = {
        trigger: triggerKey(confirmation.participantId, confirmation.kind),
      };
    }

    setConfirmation(null);
  }

  function execute() {
    if (!confirmation) {
      return;
    }

    const { participantId, kind } = confirmation;

    if (kind === "rename") {
      return;
    }

    startTransition(async () => {
      const response =
        kind === "release"
          ? await releaseParticipantAction(token, participantId)
          : kind === "reservation"
            ? await releaseReservationAction(token, participantId)
            : await removeParticipantAction(token, participantId);

      focusRequestRef.current = "result";
      setResult(response);
      setConfirmation(null);
    });
  }

  return (
    <section
      className="flex flex-col gap-5 border-t-2 border-biscuit pt-8"
      aria-labelledby="participants-title"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="participants-title"
          className="text-2xl font-semibold text-balance text-holly"
        >
          Participantes
        </h2>
        <span className="text-[0.9375rem] font-semibold text-holly-deep tabular-nums">
          {joined} de {participants.length} entraram
        </span>
      </div>

      {result.status !== "idle" && (
        <div ref={resultRef} tabIndex={-1} className="rounded-xl outline-none">
          <FormMessage state={result} />
        </div>
      )}

      <ul className="tin-list">
        {participants.map((participant) => {
          const isConfirming = confirmation?.participantId === participant.id;
          const isRenaming = isConfirming && confirmation.kind === "rename";
          const canReleaseReservation =
            !participant.claimed && participant.reservationActive;
          const canRename =
            !participant.claimed && !participant.reservationActive;
          const hasSafeAction =
            participant.claimed || canReleaseReservation || canRename;
          const hasActions = hasSafeAction || canRemove;
          const textId = `confirmation-text-${participant.id}`;
          const renameId = `rename-${participant.id}`;

          return (
            <li
              key={participant.id}
              className="flex flex-col gap-1 py-2.5 pr-1.5 pl-4 sm:gap-3 sm:py-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1 py-1.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                    <p className="min-w-0 font-semibold break-words text-ink">
                      {participant.name}
                    </p>
                    <StatusChip participant={participant} />
                  </div>
                  {participant.maskedEmail && (
                    <p className="text-[0.9375rem] break-all text-holly-deep">
                      {participant.maskedEmail}
                    </p>
                  )}
                </div>

                {!isConfirming && hasActions && (
                  <div className="-ml-3 flex flex-wrap items-center sm:ml-0 sm:shrink-0 sm:justify-end">
                    {participant.claimed && (
                      <button
                        ref={registerTrigger(
                          triggerKey(participant.id, "release"),
                        )}
                        type="button"
                        onClick={() => confirm(participant.id, "release")}
                        aria-label={`Liberar o nome de ${participant.name}`}
                        className="tin-btn-quiet text-holly-deep"
                      >
                        Liberar nome
                      </button>
                    )}
                    {canReleaseReservation && (
                      <button
                        ref={registerTrigger(
                          triggerKey(participant.id, "reservation"),
                        )}
                        type="button"
                        onClick={() => confirm(participant.id, "reservation")}
                        aria-label={`Liberar a reserva de ${participant.name}`}
                        className="tin-btn-quiet text-holly-deep"
                      >
                        Liberar reserva
                      </button>
                    )}
                    {canRename && (
                      <button
                        ref={registerTrigger(
                          triggerKey(participant.id, "rename"),
                        )}
                        type="button"
                        onClick={() => startRename(participant)}
                        aria-label={`Corrigir o nome de ${participant.name}`}
                        className="tin-btn-quiet text-holly-deep"
                      >
                        Corrigir nome
                      </button>
                    )}
                    {canRemove && (
                      <button
                        ref={registerTrigger(
                          triggerKey(participant.id, "remove"),
                        )}
                        type="button"
                        onClick={() => confirm(participant.id, "remove")}
                        aria-label={`Remover ${participant.name}`}
                        className={`tin-btn-quiet text-berry ${hasSafeAction ? "ml-4 sm:ml-2" : ""}`}
                      >
                        Remover
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isRenaming && (
                <form
                  onSubmit={submitRename}
                  onKeyDown={handleRenameKeyDown}
                  aria-label={`Corrigir o nome de ${participant.name}`}
                  className="mr-2.5 mb-1.5 flex flex-col gap-3 rounded-xl border-2 border-holly bg-parchment p-3.5"
                  noValidate
                >
                  <div>
                    <label htmlFor={renameId} className="tin-field-label">
                      Nome correto
                    </label>
                    <input
                      ref={renameInputRef}
                      id={renameId}
                      type="text"
                      required
                      maxLength={MAX_PARTICIPANT_NAME_LENGTH}
                      value={draftName}
                      onChange={(event) => {
                        setDraftName(event.target.value);
                        setRenameError("");
                      }}
                      aria-invalid={renameError ? true : undefined}
                      aria-describedby={
                        renameError
                          ? `${renameId}-hint ${renameId}-error`
                          : `${renameId}-hint`
                      }
                      className="tin-field-input mt-2"
                    />
                    <p
                      id={`${renameId}-hint`}
                      className="mt-2 text-[0.9375rem] text-pretty text-holly-deep"
                    >
                      É assim que o nome aparece no link da família. O sorteio
                      não muda.
                    </p>
                    <FieldError id={`${renameId}-error`} message={renameError} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="tin-btn min-h-11 bg-holly px-4 text-[0.9375rem] text-snow shadow-step hover:bg-holly-deep active:shadow-none disabled:translate-y-1 disabled:bg-holly-deep disabled:shadow-none"
                    >
                      {isPending ? (
                        <>
                          <Spinner />
                          <span>Salvando...</span>
                        </>
                      ) : (
                        "Salvar nome"
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={cancel}
                      disabled={isPending}
                      className="tin-btn-quiet text-holly-deep disabled:cursor-not-allowed"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              {isConfirming && !isRenaming && (
                <div
                  ref={confirmationRef}
                  tabIndex={-1}
                  role="group"
                  aria-labelledby={textId}
                  className="mr-2.5 mb-1.5 flex flex-col gap-3 rounded-xl border-2 border-berry bg-parchment p-3.5 tin-focus"
                >
                  <p
                    id={textId}
                    className="text-[0.9375rem] leading-normal text-pretty text-ink"
                  >
                    {confirmationText(
                      confirmation.kind as ConfirmationKind,
                      participant.name,
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={execute}
                      disabled={isPending}
                      className="tin-btn min-h-11 bg-berry px-4 text-[0.9375rem] text-snow shadow-step-berry hover:bg-berry-deep active:shadow-none disabled:translate-y-1 disabled:bg-berry-deep disabled:shadow-none"
                    >
                      {isPending ? (
                        <>
                          <Spinner />
                          <span>Aguarde...</span>
                        </>
                      ) : (
                        CONFIRM_LABELS[confirmation.kind as ConfirmationKind]
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={cancel}
                      disabled={isPending}
                      className="tin-btn-quiet text-holly-deep disabled:cursor-not-allowed"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {!canRemove && (
        <p className="text-[0.9375rem] leading-normal text-pretty text-holly-deep">
          O sorteio precisa de pelo menos {minParticipants} participantes, por
          isso não é possível remover ninguém agora.
        </p>
      )}
    </section>
  );
}
