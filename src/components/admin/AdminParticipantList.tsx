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
    <section className="card flex flex-col gap-4" aria-labelledby="participants-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="participants-title" className="text-lg font-semibold text-pine">
          Participantes
        </h2>
        <span className="text-sm text-foreground/70">
          {joined} de {participants.length} entraram
        </span>
      </div>

      <FormMessage state={result} />

      <ul className="flex flex-col divide-y divide-foreground/10 rounded-xl border border-foreground/10">
        {participants.map((participant) => {
          const isConfirming = confirmation?.participantId === participant.id;

          return (
            <li key={participant.id} className="flex flex-col gap-3 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold break-words">{participant.name}</p>
                  {participant.maskedEmail && (
                    <p className="text-sm text-foreground/70">
                      {participant.maskedEmail}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${participant.claimed ? "bg-pine/10 text-pine" : "bg-gold-soft text-foreground/70"}`}
                >
                  {participant.claimed ? "Entrou" : "Aguardando"}
                </span>
              </div>

              {isConfirming ? (
                <div className="flex flex-col gap-2 rounded-lg bg-wine/5 p-3">
                  <p className="text-sm">
                    {confirmation.kind === "release"
                      ? `Liberar ${participant.name}? O nome volta para a lista, o e-mail, a sessão e a lista de desejos são apagados. O sorteio não muda.`
                      : `Remover ${participant.name} do grupo? Quem tirou essa pessoa vai receber outro amigo secreto e será avisado por e-mail.`}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={execute}
                      disabled={isPending}
                      className="inline-flex items-center gap-2 rounded-lg bg-wine px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {isPending ? (
                        <>
                          <Spinner />
                          <span>Aguarde...</span>
                        </>
                      ) : confirmation.kind === "release" ? (
                        "Sim, liberar"
                      ) : (
                        "Sim, remover"
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmation(null)}
                      disabled={isPending}
                      className="rounded-lg px-3 py-2 text-sm font-semibold text-foreground/70 hover:bg-foreground/5"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {participant.claimed && (
                    <button
                      type="button"
                      onClick={() => confirm(participant.id, "release")}
                      className="rounded-lg px-3 py-2 text-sm font-semibold text-wine hover:bg-wine/5"
                    >
                      Liberar
                    </button>
                  )}
                  {canRemove && (
                    <button
                      type="button"
                      onClick={() => confirm(participant.id, "remove")}
                      className="rounded-lg px-3 py-2 text-sm font-semibold text-wine hover:bg-wine/5"
                    >
                      Remover
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {!canRemove && (
        <p className="text-sm text-foreground/70">
          O sorteio precisa de pelo menos {minParticipants} participantes, por
          isso não é possível remover ninguém agora.
        </p>
      )}
    </section>
  );
}
