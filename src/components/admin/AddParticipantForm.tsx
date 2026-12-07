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
      className="flex flex-col gap-5 border-t-2 border-biscuit pt-8"
      aria-labelledby="add-participant-title"
    >
      <div>
        <h2
          id="add-participant-title"
          className="text-2xl font-semibold text-balance text-holly"
        >
          Adicionar participante
        </h2>
        <p className="mt-2 text-[0.9375rem] leading-normal text-pretty text-holly-deep">
          A pessoa entra no sorteio sem refazer tudo: só uma pessoa muda de
          amigo secreto e será avisada por e-mail se já tiver entrado.
        </p>
      </div>

      <div>
        <label htmlFor="new-participant-name" className="tin-field-label">
          Nome
        </label>
        <input
          id="new-participant-name"
          name="name"
          type="text"
          required
          maxLength={MAX_PARTICIPANT_NAME_LENGTH}
          placeholder="Ex.: Primo João"
          className="tin-field-input mt-2"
        />
      </div>

      <div>
        <label htmlFor="new-participant-exclusion" className="tin-field-label">
          Não pode tirar nem ser tirado por{" "}
          <span className="font-normal text-holly-deep">(opcional)</span>
        </label>
        <select
          id="new-participant-exclusion"
          name="exclusionWith"
          defaultValue=""
          className="tin-field-input mt-2"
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

      <SubmitButton
        pendingLabel="Adicionando..."
        className="tin-btn-primary w-full sm:w-auto sm:self-start"
      >
        Adicionar ao sorteio
      </SubmitButton>
    </form>
  );
}
