"use client";

import Link from "next/link";
import { useState } from "react";
import type { ParticipantEntry } from "@/lib/participants";

interface NamePickerProps {
  basePath: string;
  participants: ParticipantEntry[];
}

const FILTER_THRESHOLD = 12;
const TILTS = ["-rotate-[0.6deg]", "rotate-[0.5deg]", "-rotate-[0.4deg]"];
const MUTED_TAG =
  "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-holly px-3 py-2 text-center leading-snug break-words text-holly-deep";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function countLabel(count: number): string {
  if (count === 0) {
    return "Nenhum nome encontrado.";
  }

  return count === 1 ? "1 nome encontrado." : `${count} nomes encontrados.`;
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3 8.5 3.2 3L13 4.5" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.75V8l2.25 1.5" />
    </svg>
  );
}

function StatusLine({ status }: { status: "taken" | "reserved" }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold">
      {status === "taken" ? <CheckIcon /> : <ClockIcon />}
      {status === "taken" ? "já entrou" : "confirmando"}
    </span>
  );
}

export function NamePicker({ basePath, participants }: NamePickerProps) {
  const [query, setQuery] = useState("");
  const showFilter = participants.length > FILTER_THRESHOLD;
  const needle = normalize(query);
  const visible = needle
    ? participants.filter((participant) =>
        normalize(participant.name).includes(needle),
      )
    : participants;
  const columns = participants.length > 6 ? "sm:grid-cols-3" : "";
  const hasReserved = visible.some(
    (participant) => participant.status === "reserved",
  );

  return (
    <div className="flex flex-col gap-5">
      {showFilter && (
        <div>
          <label htmlFor="name-filter" className="tin-field-label">
            Procurar meu nome
          </label>
          <input
            id="name-filter"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Digite parte do seu nome"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-controls="name-list"
            className="tin-field-input mt-2 [&::-webkit-search-cancel-button]:appearance-none"
          />
          <p role="status" className="sr-only">
            {needle ? countLabel(visible.length) : ""}
          </p>
        </div>
      )}

      {visible.length > 0 ? (
        <>
          <ul
            id="name-list"
            className={`grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4 ${columns}`}
          >
            {visible.map((participant, index) => {
              if (participant.status === "available") {
                return (
                  <li key={participant.id} className="flex">
                    <Link
                      href={`${basePath}/entrar/${participant.id}`}
                      className={`tin-btn min-h-14 w-full border-2 border-holly bg-biscuit px-3 py-3 text-center text-lg leading-snug text-balance break-words text-holly-deep shadow-step hover:bg-snow active:shadow-none ${TILTS[index % TILTS.length]}`}
                    >
                      {participant.name}
                    </Link>
                  </li>
                );
              }

              if (participant.status === "taken") {
                return (
                  <li key={participant.id} className="flex">
                    <Link
                      href={`${basePath}/voltar`}
                      className={`${MUTED_TAG} bg-snow tin-focus hover:bg-biscuit`}
                    >
                      <span className="text-base text-balance">
                        {participant.name}
                      </span>
                      <StatusLine status="taken" />
                      <span className="sr-only">, entrar de novo</span>
                    </Link>
                  </li>
                );
              }

              return (
                <li key={participant.id} className="flex">
                  <div className={`${MUTED_TAG} border-dashed`}>
                    <span className="text-base text-balance">
                      {participant.name}
                    </span>
                    <StatusLine status="reserved" />
                  </div>
                </li>
              );
            })}
          </ul>
          {hasReserved && (
            <p className="text-center text-[0.9375rem] leading-normal text-pretty text-holly-deep"
            >
              “Confirmando” quer dizer que alguém escolheu esse nome agora há
              pouco e está confirmando o e-mail.
            </p>
          )}
        </>
      ) : (
        <div className="tin-empty flex flex-col gap-1">
          <p className="text-[1.0625rem] font-semibold break-words text-ink">
            Nenhum nome com “{query.trim()}”.
          </p>
          <p>
            Confira a grafia. Se você já escolheu o seu nome, entre por “Já
            escolhi meu nome”.
          </p>
        </div>
      )}
    </div>
  );
}
