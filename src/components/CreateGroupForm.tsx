"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  createGroupAction,
  type CreateGroupFormField,
  type CreateGroupState,
} from "@/app/criar/actions";
import { ErrorIcon, FieldError } from "@/components/FieldError";
import { formatBudgetInput } from "@/lib/budget";
import {
  MAX_GROUP_PARTICIPANTS,
  MAX_PARTICIPANT_NAME_LENGTH,
  MIN_GROUP_PARTICIPANTS,
  cleanName,
  normalizeName,
} from "@/lib/validation";
import { Spinner } from "@/components/Spinner";
import { DRAFT_STORAGE_KEY } from "@/lib/draft";

type ExclusionPair = [string, string];

type ResolvedFields = Partial<Record<CreateGroupFormField, CreateGroupState>>;

interface CreateGroupDraft {
  participants: string[];
  exclusions: ExclusionPair[];
  budget: string;
}

const initialState: CreateGroupState = { status: "idle" };

const BULK_SEPARATOR = /[\n,;]+/;

function pairKey([first, second]: ExclusionPair): string {
  return [normalizeName(first), normalizeName(second)].sort().join("\u0000");
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function serializeDraft(draft: CreateGroupDraft): string {
  return JSON.stringify(draft);
}

function parseDraft(raw: string): CreateGroupDraft | null {
  let value: unknown;

  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof value !== "object" || value === null) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const names = new Map<string, string>();

  if (Array.isArray(record.participants)) {
    for (const item of record.participants) {
      if (typeof item !== "string" || names.size >= MAX_GROUP_PARTICIPANTS) {
        continue;
      }

      const cleaned = cleanName(item);

      const key = normalizeName(cleaned);

      if (
        cleaned &&
        cleaned.length <= MAX_PARTICIPANT_NAME_LENGTH &&
        !names.has(key)
      ) {
        names.set(key, cleaned);
      }
    }
  }

  const pairs = new Map<string, ExclusionPair>();

  if (Array.isArray(record.exclusions)) {
    for (const item of record.exclusions) {
      if (!Array.isArray(item) || item.length !== 2) {
        continue;
      }

      const [first, second] = item;

      if (typeof first !== "string" || typeof second !== "string") {
        continue;
      }

      const firstName = names.get(normalizeName(first));
      const secondName = names.get(normalizeName(second));

      if (!firstName || !secondName || firstName === secondName) {
        continue;
      }

      const pair: ExclusionPair = [firstName, secondName];

      pairs.set(pairKey(pair), pair);
    }
  }

  const budget =
    typeof record.budget === "string" ? formatBudgetInput(record.budget) : "";
  const draft: CreateGroupDraft = {
    participants: [...names.values()],
    exclusions: [...pairs.values()],
    budget,
  };

  if (
    draft.participants.length === 0 &&
    draft.exclusions.length === 0 &&
    !draft.budget
  ) {
    return null;
  }

  return draft;
}

function readDraft(): CreateGroupDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);

    return raw ? parseDraft(raw) : null;
  } catch {
    return null;
  }
}

function writeDraft(draft: CreateGroupDraft) {
  try {
    if (
      draft.participants.length === 0 &&
      draft.exclusions.length === 0 &&
      !draft.budget
    ) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, serializeDraft(draft));
    }
  } catch {}
}

function subscribeToNothing() {
  return () => {};
}

interface CreateGroupFormProps {
  header?: ReactNode;
}

export function CreateGroupForm({ header }: CreateGroupFormProps) {
  const isClient = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

  return (
    <CreateGroupFormBody
      key={isClient ? "client" : "server"}
      header={header}
      initialDraft={isClient ? readDraft() : null}
      canPersist={isClient}
    />
  );
}

interface CreateGroupFormBodyProps extends CreateGroupFormProps {
  initialDraft: CreateGroupDraft | null;
  canPersist: boolean;
}

function CreateGroupFormBody({
  header,
  initialDraft,
  canPersist,
}: CreateGroupFormBodyProps) {
  const [state, formAction, isPending] = useActionState(
    createGroupAction,
    initialState,
  );
  const [budget, setBudget] = useState(initialDraft?.budget ?? "");
  const [participants, setParticipants] = useState<string[]>(
    initialDraft?.participants ?? [],
  );
  const [newParticipant, setNewParticipant] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [participantsMessage, setParticipantsMessage] = useState("");
  const [exclusions, setExclusions] = useState<ExclusionPair[]>(
    initialDraft?.exclusions ?? [],
  );
  const [pairFirst, setPairFirst] = useState("");
  const [pairSecond, setPairSecond] = useState("");
  const [exclusionsMessage, setExclusionsMessage] = useState("");
  const [resolved, setResolved] = useState<ResolvedFields>({});
  const [isDraftNoteOpen, setIsDraftNoteOpen] = useState(initialDraft !== null);
  const [announcement, setAnnouncement] = useState("");
  const participantInputRef = useRef<HTMLInputElement>(null);
  const pairFirstRef = useRef<HTMLSelectElement>(null);
  const budgetRef = useRef<HTMLInputElement>(null);
  const organizerEmailRef = useRef<HTMLInputElement>(null);
  const removeButtonsRef = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocusRef = useRef<string | null>(null);
  const savedDraftRef = useRef<string | null>(
    initialDraft ? serializeDraft(initialDraft) : null,
  );

  useEffect(() => {
    if (!canPersist) {
      return;
    }

    const draft = { participants, exclusions, budget };
    const serialized = serializeDraft(draft);

    if (serialized === savedDraftRef.current) {
      return;
    }

    savedDraftRef.current = serialized;
    writeDraft(draft);
  }, [canPersist, participants, exclusions, budget]);

  useEffect(() => {
    const target = pendingFocusRef.current;

    if (target === null) {
      return;
    }

    pendingFocusRef.current = null;

    const button = target ? removeButtonsRef.current.get(target) : undefined;

    (button ?? participantInputRef.current)?.focus();
  }, [participants]);

  useEffect(() => {
    if (state.status !== "error") {
      return;
    }

    const { fieldErrors } = state;

    if (fieldErrors.participants) {
      participantInputRef.current?.focus();
    } else if (fieldErrors.exclusions) {
      (pairFirstRef.current ?? participantInputRef.current)?.focus();
    } else if (fieldErrors.budget) {
      budgetRef.current?.focus();
    } else if (fieldErrors.organizerEmail) {
      organizerEmailRef.current?.focus();
    }
  }, [state]);

  const submittedErrors = state.status === "error" ? state.fieldErrors : {};
  const errorFields = Object.keys(submittedErrors) as CreateGroupFormField[];
  const fieldErrors = Object.fromEntries(
    errorFields
      .filter((field) => resolved[field] !== state)
      .map((field) => [field, submittedErrors[field]]),
  ) as typeof submittedErrors;
  const participantsError = participantsMessage || fieldErrors.participants;
  const exclusionsError = exclusionsMessage || fieldErrors.exclusions;
  const showSummary =
    state.status === "error" &&
    (errorFields.length === 0 ||
      errorFields.some((field) => resolved[field] !== state));

  const drawSummary = [
    countLabel(participants.length, "participante", "participantes"),
    exclusions.length === 0
      ? "nenhum par"
      : countLabel(exclusions.length, "par", "pares"),
    budget || "sem valor sugerido",
  ].join(" · ");

  function markResolved(field: CreateGroupFormField) {
    setResolved((current) => ({ ...current, [field]: state }));
  }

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
      markResolved("participants");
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
    addParticipants(
      bulkText
        .split(BULK_SEPARATOR)
        .map((name) => name.trim())
        .filter(Boolean),
    );
    setBulkText("");
    setIsBulkOpen(false);
  }

  function handleRemoveParticipant(participant: string) {
    const key = normalizeName(participant);
    const index = participants.findIndex(
      (item) => normalizeName(item) === key,
    );
    const neighbor = participants[index + 1] ?? participants[index - 1];

    pendingFocusRef.current = neighbor ? normalizeName(neighbor) : "";
    setAnnouncement(`${participant} removido`);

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
    markResolved("participants");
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
    markResolved("exclusions");
    setPairFirst("");
    setPairSecond("");
    setExclusionsMessage("");
  }

  function handleRemoveExclusion(pair: ExclusionPair) {
    setExclusions((current) =>
      current.filter((item) => pairKey(item) !== pairKey(pair)),
    );
    markResolved("exclusions");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    let submitted = participants;

    if (cleanName(newParticipant)) {
      const added = addParticipants([newParticipant]);

      if (added.length === 0) {
        participantInputRef.current?.focus();
        return;
      }

      submitted = [...participants, ...added];
      setNewParticipant("");
    }

    if (submitted.length < MIN_GROUP_PARTICIPANTS) {
      setParticipantsMessage(
        `Adicione pelo menos ${MIN_GROUP_PARTICIPANTS} participantes.`,
      );
      participantInputRef.current?.focus();
      return;
    }

    const formData = new FormData(event.currentTarget);
    formData.set("participants", JSON.stringify(submitted));
    startTransition(() => formAction(formData));
  }

  function handleStartOver() {
    setParticipants([]);
    setExclusions([]);
    setBudget("");
    setPairFirst("");
    setPairSecond("");
    setParticipantsMessage("");
    setExclusionsMessage("");
    setIsDraftNoteOpen(false);
    participantInputRef.current?.focus();
  }

  return (
    <>
      {header}
      {isDraftNoteOpen && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl bg-biscuit py-1.5 pr-1.5 pl-4"
        >
          <p className="py-2 text-[0.9375rem] font-semibold text-ink">
            Recuperamos sua lista.
          </p>
          <div className="-ml-3 flex flex-wrap gap-1 sm:ml-0">
            <button
              type="button"
              onClick={handleStartOver}
              className="tin-btn-quiet text-berry hover:bg-parchment"
            >
              Começar do zero
            </button>
            <button
              type="button"
              onClick={() => {
                setIsDraftNoteOpen(false);
                participantInputRef.current?.focus();
              }}
              aria-label="Fechar aviso"
              className="tin-btn-quiet text-holly-deep hover:bg-parchment"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-10" noValidate>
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

        <section
          className="flex flex-col gap-5"
          aria-labelledby="participants-title"
        >
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2
                id="participants-title"
                className="text-2xl font-semibold text-balance text-holly"
              >
                Participantes
              </h2>
              <span
                aria-live="polite"
                className="text-[0.9375rem] font-semibold text-holly-deep tabular-nums"
              >
                {participants.length > 0 &&
                  `${participants.length} ${
                    participants.length === 1 ? "participante" : "participantes"
                  }`}
              </span>
            </div>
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
                ref={participantInputRef}
                id="newParticipant"
                type="text"
                maxLength={MAX_PARTICIPANT_NAME_LENGTH}
                placeholder="Ex.: Tia Maria"
                value={newParticipant}
                onChange={(event) => setNewParticipant(event.target.value)}
                onKeyDown={handleNewParticipantKeyDown}
                aria-invalid={participantsError ? true : undefined}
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
            <FieldError id="participants-error" message={participantsError} />
          </div>

          {isBulkOpen ? (
            <div>
              <label htmlFor="bulkParticipants" className="tin-field-label">
                Cole os nomes
              </label>
              <p
                id="bulkParticipants-hint"
                className="mt-1 text-[0.9375rem] text-pretty text-holly-deep"
              >
                Um nome por linha ou separados por vírgula.
              </p>
              <textarea
                id="bulkParticipants"
                rows={6}
                value={bulkText}
                onChange={(event) => setBulkText(event.target.value)}
                placeholder={"Ana\nBruno, Carla"}
                aria-describedby="bulkParticipants-hint"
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
              className="tin-link-block self-start text-[0.9375rem]"
            >
              Colar vários nomes de uma vez
            </button>
          )}

          {participants.length > 0 ? (
            <ul className="tin-list">
              {participants.map((participant) => (
                <li
                  key={normalizeName(participant)}
                  className="flex items-center justify-between gap-3 py-1 pr-1.5 pl-4"
                >
                  <span className="min-w-0 break-words text-ink">
                    {participant}
                  </span>
                  <button
                    ref={(node) => {
                      const key = normalizeName(participant);

                      if (node) {
                        removeButtonsRef.current.set(key, node);
                      } else {
                        removeButtonsRef.current.delete(key);
                      }
                    }}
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
            <p className="tin-empty">Nenhum participante adicionado ainda.</p>
          )}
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
            <p className="tin-empty">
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
                    ref={pairFirstRef}
                    id="pairFirst"
                    value={pairFirst}
                    onChange={(event) => setPairFirst(event.target.value)}
                    aria-invalid={exclusionsError ? true : undefined}
                    aria-describedby={
                      exclusionsError ? "exclusions-error" : undefined
                    }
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
                    E outra pessoa
                  </label>
                  <select
                    id="pairSecond"
                    value={pairSecond}
                    onChange={(event) => setPairSecond(event.target.value)}
                    aria-describedby={
                      exclusionsError ? "exclusions-error" : undefined
                    }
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

          <FieldError id="exclusions-error" message={exclusionsError} />

          {exclusions.length > 0 && (
            <ul className="tin-list">
              {exclusions.map((pair) => (
                <li
                  key={pairKey(pair)}
                  className="flex items-center justify-between gap-3 py-1 pr-1.5 pl-4"
                >
                  <span className="min-w-0 break-words text-ink">
                    {pair[0]} <span className="text-holly-deep">e</span>{" "}
                    {pair[1]}{" "}
                    <span className="text-holly-deep">não se tiram</span>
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

        <section
          className="flex flex-col gap-5 border-t-2 border-biscuit pt-8"
          aria-labelledby="budget-title"
        >
          <h2
            id="budget-title"
            className="text-2xl font-semibold text-balance text-holly"
          >
            Valor do presente
          </h2>

          <div className="sm:max-w-xs">
            <label htmlFor="budget" className="tin-field-label">
              Valor sugerido{" "}
              <span className="font-normal text-holly-deep">(opcional)</span>
            </label>
            <input
              ref={budgetRef}
              id="budget"
              name="budget"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Ex.: R$ 100,00"
              value={budget}
              onChange={(event) => {
                setBudget(formatBudgetInput(event.target.value));
                markResolved("budget");
              }}
              aria-invalid={fieldErrors.budget ? true : undefined}
              aria-describedby={
                fieldErrors.budget ? "budget-hint budget-error" : "budget-hint"
              }
              className="tin-field-input mt-2 tabular-nums"
            />
            <p
              id="budget-hint"
              className="mt-2 text-[0.9375rem] text-pretty text-holly-deep"
            >
              Deixe em branco para não sugerir um valor.
            </p>
            <FieldError id="budget-error" message={fieldErrors.budget} />
          </div>
        </section>

        <section
          className="flex flex-col gap-5 border-t-2 border-biscuit pt-8"
          aria-labelledby="organizer-email-title"
        >
          <h2
            id="organizer-email-title"
            className="text-2xl font-semibold text-balance text-holly"
          >
            Link de organizador
          </h2>

          <div>
            <label htmlFor="organizerEmail" className="tin-field-label">
              Seu e-mail{" "}
              <span className="font-normal text-holly-deep">
                (para receber o link de organizador)
              </span>
            </label>
            <input
              ref={organizerEmailRef}
              id="organizerEmail"
              name="organizerEmail"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              placeholder="voce@exemplo.com"
              onChange={() => markResolved("organizerEmail")}
              aria-invalid={fieldErrors.organizerEmail ? true : undefined}
              aria-describedby={
                fieldErrors.organizerEmail
                  ? "organizerEmail-hint organizerEmail-error"
                  : "organizerEmail-hint"
              }
              className="tin-field-input mt-2"
            />
            <p
              id="organizerEmail-hint"
              className="mt-2 text-[0.9375rem] text-pretty text-holly-deep"
            >
              Opcional. Usamos só para mandar o link agora, e o e-mail não fica
              guardado.
            </p>
            <FieldError
              id="organizerEmail-error"
              message={fieldErrors.organizerEmail}
            />
          </div>
        </section>

        <div className="flex flex-col gap-5 border-t-2 border-biscuit pt-8">
          {participants.length > 0 && (
            <div>
              <p className="font-semibold text-ink tabular-nums">
                {drawSummary}
              </p>
              <p className="mt-1 text-[0.9375rem] text-pretty text-holly-deep">
                Os nomes aparecem assim no link da família.
              </p>
            </div>
          )}

          {showSummary && state.status === "error" && (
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
