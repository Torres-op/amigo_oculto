"use client";

import { useActionState } from "react";
import {
  addParticipantAction,
  type AdminFormState,
} from "@/app/admin/[token]/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { MAX_PARTICIPANT_NAME_LENGTH } from "@/lib/validation";

interface AddParticipantFormProps {
  token: string;
  participants: { id: string; name: string }[];
}

const initialState: AdminFormState = { status: "idle" };

export function AddParticipantForm({
  token,
  participants,
}: AddParticipantFormProps) {
  const [state, formAction] = useActionState(
    addParticipantAction.bind(null, token),
    initialState,
  );

  return (
    <form
      action={formAction}
      className="card flex flex-col gap-4"
      aria-labelledby="add-participant-title"
    >
      <div>
        <h2 id="add-participant-title" className="text-lg font-semibold text-pine">
          Adicionar participante
        </h2>
        <p className="mt-1 text-sm text-foreground/70">
          A pessoa entra no sorteio sem refazer tudo: só uma pessoa muda de
          amigo secreto e será avisada por e-mail se já tiver entrado.
        </p>
      </div>

      <div>
        <label htmlFor="new-participant-name" className="field-label">
          Nome
        </label>
        <input
          id="new-participant-name"
          name="name"
          type="text"
          required
          maxLength={MAX_PARTICIPANT_NAME_LENGTH}
          placeholder="Ex.: Primo João"
          className="field-input mt-2"
        />
      </div>

      <div>
        <label htmlFor="new-participant-exclusion" className="field-label">
          Não pode tirar nem ser tirado por{" "}
          <span className="font-normal text-foreground/70">(opcional)</span>
        </label>
        <select
          id="new-participant-exclusion"
          name="exclusionWith"
          defaultValue=""
          className="field-input mt-2"
        >
          <option value="">Ninguém</option>
          {participants.map((participant) => (
            <option key={participant.id} value={participant.id}>
              {participant.name}
            </option>
          ))}
        </select>
      </div>

      <FormMessage state={state} />

      <SubmitButton pendingLabel="Adicionando...">Adicionar ao sorteio</SubmitButton>
    </form>
  );
}
