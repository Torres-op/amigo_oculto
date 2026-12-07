"use client";

import Link from "next/link";
import { useState } from "react";

interface NamePickerProps {
  basePath: string;
  participants: { id: string; name: string }[];
}

const FILTER_THRESHOLD = 12;
const TILTS = ["-rotate-[0.6deg]", "rotate-[0.5deg]", "-rotate-[0.4deg]"];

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
        <ul
          id="name-list"
          className={`grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4 ${columns}`}
        >
          {visible.map((participant, index) => (
            <li key={participant.id} className="flex">
              <Link
                href={`${basePath}/entrar/${participant.id}`}
                className={`tin-btn min-h-14 w-full border-2 border-holly bg-biscuit px-3 py-3 text-center text-lg leading-snug text-balance break-words text-holly-deep shadow-step hover:bg-snow active:shadow-none ${TILTS[index % TILTS.length]}`}
              >
                {participant.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col gap-1 rounded-2xl border-2 border-dashed border-holly bg-biscuit px-4 py-5 text-center">
          <p className="text-[1.0625rem] font-semibold break-words text-ink">
            Nenhum nome com “{query.trim()}”.
          </p>
          <p className="text-[0.9375rem] leading-normal text-pretty text-holly-deep">
            Confira a grafia. Se você já escolheu o seu nome, entre por “Já
            escolhi meu nome”.
          </p>
        </div>
      )}
    </div>
  );
}
