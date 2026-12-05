"use client";

import {
  useActionState,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createGroupAction, type CreateGroupState } from "@/app/criar/actions";
import { ErrorIcon, FieldError } from "@/components/FieldError";
import { GroupCreatedSuccess } from "@/components/GroupCreatedSuccess";
import {
  MAX_BUDGET_LENGTH,
  MAX_GROUP_NAME_LENGTH,
  MAX_GROUP_PARTICIPANTS,
  MAX_PARTICIPANT_NAME_LENGTH,
  MIN_GROUP_PARTICIPANTS,
  cleanName,
  normalizeName,
} from "@/lib/validation";
import { Spinner } from "@/components/Spinner";

type ExclusionPair = [string, string];

const initialState: CreateGroupState = { status: "idle" };

function pairKey([first, second]: ExclusionPair): string {
  return [normalizeName(first), normalizeName(second)].sort().join("\u0000");
}

interface CreateGroupFormProps {
  header?: ReactNode;
}

export function CreateGroupForm({ header }: CreateGroupFormProps) {
  const [state, formAction, isPending] = useActionState(
    createGroupAction,
    initialState,
  );
  const [name, setName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [budget, setBudget] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);
  const [newParticipant, setNewParticipant] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [participantsMessage, setParticipantsMessage] = useState("");
  const [exclusions, setExclusions] = useState<ExclusionPair[]>([]);
  const [pairFirst, setPairFirst] = useState("");
  const [pairSecond, setPairSecond] = useState("");
  const [exclusionsMessage, setExclusionsMessage] = useState("");

  if (state.status === "success") {
    return (
      <GroupCreatedSuccess
        groupName={state.groupName}
        publicUrl={state.publicUrl}
        adminUrl={state.adminUrl}
      />
    );
  }

  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  const participantsError = participantsMessage || fieldErrors.participants;
  const exclusionsError = exclusionsMessage || fieldErrors.exclusions;

  function addParticipants(rawNames: string[]): string[] {
    const known = new Set(participants.map(normalizeName));
    const added: string[] = [];
    const duplicated: string[] = [];
    let tooLong = false;

    for (const rawName of rawNames) {
      const cleaned = cleanName(rawName);

      if (!cleaned) {
        continue;
      }

      if (cleaned.length > MAX_PARTICIPANT_NAME_LENGTH) {
        tooLong = true;
        continue;
      }

      const key = normalizeName(cleaned);

      if (known.has(key)) {
        duplicated.push(cleaned);
        continue;
      }

      if (participants.length + added.length >= MAX_GROUP_PARTICIPANTS) {
        setParticipantsMessage(
          `O grupo pode ter no máximo ${MAX_GROUP_PARTICIPANTS} participantes.`,
        );
        break;
      }

      known.add(key);
      added.push(cleaned);
    }

    if (added.length > 0) {
      setParticipants((current) => [...current, ...added]);
    }

    if (duplicated.length > 0) {
      setParticipantsMessage(
        `Já está na lista: ${duplicated.join(", ")}. Use um sobrenome ou apelido para diferenciar.`,
      );
    } else if (tooLong) {
      setParticipantsMessage(
        `Cada nome pode ter no máximo ${MAX_PARTICIPANT_NAME_LENGTH} caracteres.`,
      );
    } else if (added.length > 0) {
      setParticipantsMessage("");
    }

    return added;
  }

  function handleAddParticipant() {
    if (addParticipants([newParticipant]).length > 0) {
      setNewParticipant("");
    }
  }

  function handleNewParticipantKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddParticipant();
    }
  }

  function handleAddBulk() {
    addParticipants(bulkText.split(/\r?\n/));
    setBulkText("");
    setIsBulkOpen(false);
  }

  function handleRemoveParticipant(participant: string) {
    const key = normalizeName(participant);

    setParticipants((current) =>
      current.filter((item) => normalizeName(item) !== key),
    );
    setExclusions((current) =>
      current.filter(
        ([first, second]) =>
          normalizeName(first) !== key && normalizeName(second) !== key,
      ),
    );

    if (normalizeName(pairFirst) === key) {
      setPairFirst("");
    }

    if (normalizeName(pairSecond) === key) {
      setPairSecond("");
    }

    setParticipantsMessage("");
  }

  function handleAddExclusion() {
    if (!pairFirst || !pairSecond) {
      setExclusionsMessage("Escolha as duas pessoas do par.");
      return;
    }

    if (normalizeName(pairFirst) === normalizeName(pairSecond)) {
      setExclusionsMessage("Escolha duas pessoas diferentes.");
      return;
    }

    const pair: ExclusionPair = [pairFirst, pairSecond];

    if (exclusions.some((item) => pairKey(item) === pairKey(pair))) {
      setExclusionsMessage("Esse par já foi adicionado.");
      return;
    }

    setExclusions((current) => [...current, pair]);
    setPairFirst("");
    setPairSecond("");
    setExclusionsMessage("");
  }

  function handleRemoveExclusion(pair: ExclusionPair) {
    setExclusions((current) =>
      current.filter((item) => pairKey(item) !== pairKey(pair)),
    );
  }

  return (
    <>
      {header}
      <form action={formAction} className="flex flex-col gap-10" noValidate>
        <input
          type="hidden"
          name="participants"
          value={JSON.stringify(participants)}
        />
        <input
          type="hidden"
          name="exclusions"
          value={JSON.stringify(exclusions)}
        />

        <section className="flex flex-col gap-5" aria-labelledby="event-title">
          <h2
            id="event-title"
            className="text-2xl font-semibold text-balance text-holly"
          >
            Sobre o evento
          </h2>

          <div>
            <label htmlFor="name" className="tin-field-label">
              Nome do evento
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              maxLength={MAX_GROUP_NAME_LENGTH}
              placeholder="Ex.: Natal da Família Silva 2026"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={fieldErrors.name ? "name-error" : undefined}
              className="tin-field-input mt-2"
            />
            <FieldError
              id="name-error"
              message={fieldErrors.name}
              variant="tin"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="eventDate" className="tin-field-label">
                Data{" "}
                <span className="font-normal text-holly-deep">(opcional)</span>
              </label>
              <input
                id="eventDate"
                name="eventDate"
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
                aria-invalid={fieldErrors.eventDate ? true : undefined}
                aria-describedby={
                  fieldErrors.eventDate ? "eventDate-error" : undefined
                }
                className="tin-field-input mt-2"
              />
              <FieldError
                id="eventDate-error"
                message={fieldErrors.eventDate}
                variant="tin"
              />
            </div>

            <div>
              <label htmlFor="budget" className="tin-field-label">
                Valor sugerido{" "}
                <span className="font-normal text-holly-deep">(opcional)</span>
              </label>
              <input
                id="budget"
                name="budget"
                type="text"
                maxLength={MAX_BUDGET_LENGTH}
                placeholder="Ex.: R$ 100"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                aria-invalid={fieldErrors.budget ? true : undefined}
                aria-describedby={
                  fieldErrors.budget ? "budget-error" : undefined
                }
                className="tin-field-input mt-2"
              />
              <FieldError
                id="budget-error"
                message={fieldErrors.budget}
                variant="tin"
              />
            </div>
          </div>
        </section>

        <section
          className="flex flex-col gap-5 border-t-2 border-biscuit pt-8"
          aria-labelledby="participants-title"
        >
          <div>
            <h2
              id="participants-title"
              className="text-2xl font-semibold text-balance text-holly"
            >
              Participantes
            </h2>
            <p className="mt-2 text-[0.9375rem] leading-normal text-pretty text-holly-deep">
              Adicione pelo menos {MIN_GROUP_PARTICIPANTS} pessoas. Os nomes
              aparecem no link para cada um escolher o seu.
            </p>
          </div>

          <div>
            <label htmlFor="newParticipant" className="tin-field-label">
              Nome do participante
            </label>
            <div className="mt-2 flex gap-2.5">
              <input
                id="newParticipant"
                type="text"
                maxLength={MAX_PARTICIPANT_NAME_LENGTH}
                placeholder="Ex.: Tia Maria"
                value={newParticipant}
                onChange={(event) => setNewParticipant(event.target.value)}
                onKeyDown={handleNewParticipantKeyDown}
                aria-describedby={
                  participantsError ? "participants-error" : undefined
                }
                className="tin-field-input"
              />
              <button
                type="button"
                onClick={handleAddParticipant}
                className="tin-btn-secondary shrink-0"
              >
                Adicionar
              </button>
            </div>
          </div>

          {isBulkOpen ? (
            <div>
              <label htmlFor="bulkParticipants" className="tin-field-label">
                Cole os nomes, um por linha
              </label>
              <textarea
                id="bulkParticipants"
                rows={6}
                value={bulkText}
                onChange={(event) => setBulkText(event.target.value)}
                placeholder={"Ana\nBruno\nCarla"}
                className="tin-field-input mt-2"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleAddBulk}
                  className="tin-btn-secondary"
                >
                  Adicionar nomes
                </button>
                <button
                  type="button"
                  onClick={() => setIsBulkOpen(false)}
                  className="tin-btn-quiet text-holly-deep"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsBulkOpen(true)}
              className="tin-link self-start text-[0.9375rem]"
            >
              Colar vários nomes de uma vez
            </button>
          )}

          <FieldError
            id="participants-error"
            message={participantsError}
            variant="tin"
          />

          {participants.length > 0 ? (
            <ul className="tin-list">
              {participants.map((participant) => (
                <li
                  key={normalizeName(participant)}
                  className="flex items-center justify-between gap-3 py-1 pr-1.5 pl-4"
                >
                  <span className="break-words text-ink">{participant}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveParticipant(participant)}
                    aria-label={`Remover ${participant}`}
                    className="tin-btn-quiet shrink-0 text-berry"
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border-2 border-dashed border-holly px-4 py-6 text-center text-[0.9375rem] text-holly-deep">
              Nenhum participante adicionado ainda.
            </p>
          )}

          <p className="text-[0.9375rem] font-semibold text-holly-deep tabular-nums">
            {participants.length}{" "}
            {participants.length === 1 ? "participante" : "participantes"}
          </p>
        </section>

        <section
          className="flex flex-col gap-5 border-t-2 border-biscuit pt-8"
          aria-labelledby="exclusions-title"
        >
          <div>
            <h2
              id="exclusions-title"
              className="text-2xl font-semibold text-balance text-holly"
            >
              Quem não pode se tirar{" "}
              <span className="font-sans text-base font-normal tracking-normal text-holly-deep">
                (opcional)
              </span>
            </h2>
            <p className="mt-2 text-[0.9375rem] leading-normal text-pretty text-holly-deep">
              Útil para casais ou pessoas que moram juntas. A regra vale nos
              dois sentidos.
            </p>
          </div>

          {participants.length < 2 ? (
            <p className="rounded-2xl bg-biscuit px-4 py-3 text-[0.9375rem] text-pretty text-holly-deep">
              Adicione os participantes para escolher os pares.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pairFirst" className="tin-field-label">
                    Pessoa
                  </label>
                  <select
                    id="pairFirst"
                    value={pairFirst}
                    onChange={(event) => setPairFirst(event.target.value)}
                    className="tin-field-input mt-2"
                  >
                    <option value="">Escolha...</option>
                    {participants.map((participant) => (
                      <option
                        key={normalizeName(participant)}
                        value={participant}
                      >
                        {participant}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="pairSecond" className="tin-field-label">
                    Não pode tirar
                  </label>
                  <select
                    id="pairSecond"
                    value={pairSecond}
                    onChange={(event) => setPairSecond(event.target.value)}
                    className="tin-field-input mt-2"
                  >
                    <option value="">Escolha...</option>
                    {participants
                      .filter(
                        (participant) =>
                          normalizeName(participant) !==
                          normalizeName(pairFirst),
                      )
                      .map((participant) => (
                        <option
                          key={normalizeName(participant)}
                          value={participant}
                        >
                          {participant}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddExclusion}
                className="tin-btn-secondary sm:self-start"
              >
                Adicionar par
              </button>
            </div>
          )}

          <FieldError
            id="exclusions-error"
            message={exclusionsError}
            variant="tin"
          />

          {exclusions.length > 0 && (
            <ul className="tin-list">
              {exclusions.map((pair) => (
                <li
                  key={pairKey(pair)}
                  className="flex items-center justify-between gap-3 py-1 pr-1.5 pl-4"
                >
                  <span className="break-words text-ink">
                    {pair[0]} <span className="text-holly-deep">e</span>{" "}
                    {pair[1]}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveExclusion(pair)}
                    aria-label={`Remover o par ${pair[0]} e ${pair[1]}`}
                    className="tin-btn-quiet shrink-0 text-berry"
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-5 border-t-2 border-biscuit pt-8">
          {state.status === "error" && (
            <p role="alert" className="tin-alert">
              <ErrorIcon className="mt-px size-5" />
              <span>{state.message}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="tin-btn-primary w-full"
          >
            {isPending ? (
              <>
                <Spinner />
                <span>Sorteando...</span>
              </>
            ) : (
              "Criar e sortear"
            )}
          </button>
        </div>
      </form>
    </>
  );
}
