"use client";

import {
  startTransition,
  useActionState,
  useState,
  type FormEvent,
} from "react";
import {
  addParticipantAction,
  type AdminFormState,
} from "@/app/admin/[token]/actions";
import { FormMessage } from "@/components/FormMessage";
import { Spinner } from "@/components/Spinner";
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
  const [state, formAction, isPending] = useActionState(
    addParticipantAction.bind(null, token),
    initialState,
  );
  const [name, setName] = useState("");
  const [exclusionWith, setExclusionWith] = useState("");
  const [handledState, setHandledState] = useState(state);

  if (state !== handledState) {
    setHandledState(state);

    if (state.status === "success") {
      setName("");
      setExclusionWith("");
    }
  }

  const selectedExclusion = participants.some(
    (participant) => participant.id === exclusionWith,
  )
    ? exclusionWith
    : "";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form
      onSubmit={handleSubmit}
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
          value={name}
          onChange={(event) => setName(event.target.value)}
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
          value={selectedExclusion}
          onChange={(event) => setExclusionWith(event.target.value)}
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

      <button
        type="submit"
        disabled={isPending}
        aria-disabled={isPending}
        className="tin-btn-secondary w-full sm:w-auto sm:self-start"
      >
        {isPending ? (
          <>
            <Spinner />
            <span>Adicionando...</span>
          </>
        ) : (
          "Adicionar ao sorteio"
        )}
      </button>
    </form>
  );
}
