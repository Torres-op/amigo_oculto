"use client";

import { useState, useTransition } from "react";
import {
  releaseParticipantAction,
  removeParticipantAction,
  type AdminFormState,
} from "@/app/admin/[token]/actions";
import { FormMessage } from "@/components/FormMessage";
import type { AdminParticipant } from "@/lib/admin";
import { Spinner } from "@/components/Spinner";

interface AdminParticipantListProps {
  token: string;
  participants: AdminParticipant[];
  minParticipants: number;
}

function StatusChip({ claimed }: { claimed: boolean }) {
  if (claimed) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-holly bg-holly py-0.5 pr-2.5 pl-1.5 text-[0.9375rem] font-semibold text-snow">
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

  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-holly py-0.5 pr-2.5 pl-1.5 text-[0.9375rem] font-semibold text-holly-deep">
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

type PendingConfirmation = {
  participantId: string;
  kind: "release" | "remove";
} | null;

export function AdminParticipantList({
  token,
  participants,
  minParticipants,
}: AdminParticipantListProps) {
  const [result, setResult] = useState<AdminFormState>({ status: "idle" });
  const [confirmation, setConfirmation] = useState<PendingConfirmation>(null);
  const [isPending, startTransition] = useTransition();
  const canRemove = participants.length > minParticipants;
  const joined = participants.filter((participant) => participant.claimed).length;

  function confirm(participantId: string, kind: "release" | "remove") {
    setResult({ status: "idle" });
    setConfirmation({ participantId, kind });
  }

  function execute() {
    if (!confirmation) {
      return;
    }

    const { participantId, kind } = confirmation;

    startTransition(async () => {
      const response =
        kind === "release"
          ? await releaseParticipantAction(token, participantId)
          : await removeParticipantAction(token, participantId);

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

      <FormMessage state={result} />

      <ul className="tin-list">
        {participants.map((participant) => {
          const isConfirming = confirmation?.participantId === participant.id;

          return (
            <li key={participant.id} className="flex flex-col gap-3 px-4 py-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                    <p className="font-semibold break-words text-ink">
                      {participant.name}
                    </p>
                    <StatusChip claimed={participant.claimed} />
                  </div>
                  {participant.maskedEmail && (
                    <p className="text-[0.9375rem] break-all text-holly-deep">
                      {participant.maskedEmail}
                    </p>
                  )}
                </div>

                {!isConfirming && (participant.claimed || canRemove) && (
                  <div className="-ml-3 flex shrink-0 flex-wrap gap-1 sm:-mr-2 sm:ml-0">
                    {participant.claimed && (
                      <button
                        type="button"
                        onClick={() => confirm(participant.id, "release")}
                        aria-label={`Liberar o nome de ${participant.name}`}
                        className="tin-btn-quiet text-holly-deep"
                      >
                        Liberar nome
                      </button>
                    )}
                    {canRemove && (
                      <button
                        type="button"
                        onClick={() => confirm(participant.id, "remove")}
                        aria-label={`Remover ${participant.name}`}
                        className="tin-btn-quiet text-berry"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isConfirming && (
                <div className="flex flex-col gap-3 rounded-xl border-2 border-berry bg-parchment p-3.5">
                  <p className="text-[0.9375rem] leading-normal text-pretty text-ink">
                    {confirmation.kind === "release"
                      ? `Liberar o nome de ${participant.name}? O nome volta para a lista, o e-mail, a sessão e a lista de desejos são apagados. O sorteio não muda.`
                      : `Remover ${participant.name} do grupo? Quem tirou essa pessoa vai receber outro amigo secreto e será avisado por e-mail.`}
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
                      ) : confirmation.kind === "release" ? (
                        "Sim, liberar nome"
                      ) : (
                        "Sim, remover"
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmation(null)}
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
