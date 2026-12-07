"use client";

import {
  startTransition,
  useActionState,
  useState,
  type FormEvent,
} from "react";
import {
  addExclusionAction,
  type AdminFormState,
} from "@/app/admin/[token]/actions";
import { FormMessage } from "@/components/FormMessage";
import { Spinner } from "@/components/Spinner";

interface AddExclusionFormProps {
  token: string;
  participants: { id: string; name: string }[];
}

const initialState: AdminFormState = { status: "idle" };

export function AddExclusionForm({
  token,
  participants,
}: AddExclusionFormProps) {
  const [state, formAction, isPending] = useActionState(
    addExclusionAction.bind(null, token),
    initialState,
  );
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [handledState, setHandledState] = useState(state);

  if (state !== handledState) {
    setHandledState(state);

    if (state.status === "success") {
      setFirst("");
      setSecond("");
    }
  }

  const known = new Set(participants.map((participant) => participant.id));
  const selectedFirst = known.has(first) ? first : "";
  const selectedSecond =
    known.has(second) && second !== selectedFirst ? second : "";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
      aria-labelledby="add-exclusion-title"
      aria-describedby="add-exclusion-hint"
    >
      <div>
        <h3
          id="add-exclusion-title"
          className="text-lg font-semibold text-balance text-ink"
        >
          Adicionar par
        </h3>
        <p
          id="add-exclusion-hint"
          className="mt-1 text-[0.9375rem] leading-normal text-pretty text-holly-deep"
        >
          Se o sorteio atual já junta esse par, só quem for afetado recebe
          outro amigo secreto e é avisado por e-mail.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="exclusion-first" className="tin-field-label">
            Pessoa
          </label>
          <select
            id="exclusion-first"
            name="first"
            required
            value={selectedFirst}
            onChange={(event) => setFirst(event.target.value)}
            className="tin-field-input mt-2"
          >
            <option value="">Escolha...</option>
            {participants.map((participant) => (
              <option key={participant.id} value={participant.id}>
                {participant.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="exclusion-second" className="tin-field-label">
            E outra pessoa
          </label>
          <select
            id="exclusion-second"
            name="second"
            required
            value={selectedSecond}
            onChange={(event) => setSecond(event.target.value)}
            className="tin-field-input mt-2"
          >
            <option value="">Escolha...</option>
            {participants
              .filter((participant) => participant.id !== selectedFirst)
              .map((participant) => (
                <option key={participant.id} value={participant.id}>
                  {participant.name}
                </option>
              ))}
          </select>
        </div>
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
          "Adicionar par"
        )}
      </button>
    </form>
  );
}
