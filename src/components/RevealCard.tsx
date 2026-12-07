"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

interface RevealCardProps {
  receiverName: string;
  children?: ReactNode;
}

function Sparkle({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 fill-tinsel ${className}`}
    >
      <path d="M12 0c.9 6.4 4.7 10.2 12 12-7.3 1.8-11.1 5.6-12 12-.9-6.4-4.7-10.2-12-12C7.3 10.2 11.1 6.4 12 0Z" />
    </svg>
  );
}

function SealIcon() {
  return (
    <span className="relative flex size-16 items-center justify-center rounded-full bg-snow text-berry">
      <span className="absolute inset-1 rounded-full border-2 border-dashed border-berry" />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-7"
      >
        <rect x="3.5" y="8.5" width="17" height="4" rx="1" />
        <path d="M5 12.5v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" />
        <path d="M12 8.5v12" />
        <path d="M12 8.5c-1.2-2.9-3.4-4.6-5-3.6-1.4.9-.6 3.6 5 3.6Z" />
        <path d="M12 8.5c1.2-2.9 3.4-4.6 5-3.6 1.4.9.6 3.6-5 3.6Z" />
      </svg>
    </span>
  );
}

function PointerVerb() {
  return (
    <>
      <span className="pointer-fine:hidden">Toque</span>
      <span className="hidden pointer-fine:inline">Clique</span>
    </>
  );
}

export function RevealCard({ receiverName, children }: RevealCardProps) {
  const [revealed, setRevealed] = useState(false);
  const longestWord = Math.max(
    ...receiverName.split(/\s+/).map((word) => word.length),
  );
  const nameFit = { "--name-chars": longestWord } as CSSProperties;

  return (
    <>
      <button
        type="button"
        onClick={() => setRevealed((current) => !current)}
        aria-expanded={revealed}
        aria-controls="reveal-details"
        aria-label="Mostrar quem você tirou"
        className="group block w-full rounded-card tin-focus perspective-distant"
      >
        <span
          className={`relative grid min-h-64 w-full transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] transform-3d motion-reduce:transition-none ${revealed ? "rotate-y-180" : ""}`}
        >
          <span className="col-start-1 row-start-1 flex flex-col overflow-hidden rounded-card bg-berry text-snow shadow-shelf backface-hidden">
            <span className="m-2.5 flex flex-1 flex-col items-center justify-center gap-4 rounded-[1.25rem] border-2 border-dashed border-snow px-5 py-7 text-center">
              <SealIcon />
              <span className="flex flex-col items-center gap-1.5">
                <span className="font-display text-[1.75rem] leading-tight font-semibold text-balance sm:text-3xl">
                  <PointerVerb /> para revelar seu amigo secreto
                </span>
                <span className="text-[0.9375rem] text-snow">
                  Confira se ninguém está olhando
                </span>
              </span>
            </span>
          </span>
          <span className="col-start-1 row-start-1 flex rotate-y-180 flex-col rounded-card border-2 border-holly bg-biscuit text-holly-deep shadow-step backface-hidden">
            <span className="@container m-2.5 flex flex-1 flex-col items-center justify-center gap-4 rounded-[1.25rem] border-2 border-dashed border-holly px-5 py-7 text-center">
              <span className="flex flex-col items-center gap-1">
                <span className="text-[1.0625rem] font-semibold text-holly-deep">
                  Você tirou
                </span>
                <span className="flex items-center gap-3">
                  <Sparkle className="size-4 -rotate-12" />
                  <span
                    style={nameFit}
                    className="min-w-0 font-display text-[length:max(1.75rem,min(clamp(2.75rem,12vw,4.5rem),calc((100cqi_-_4rem)_/_(var(--name-chars)_*_0.62))))] leading-[1.05] font-semibold text-balance break-words text-berry"
                  >
                    {receiverName}
                  </span>
                  <Sparkle className="size-5 rotate-6" />
                </span>
              </span>
              <span className="text-[0.9375rem] text-holly-deep">
                <PointerVerb /> para esconder
              </span>
            </span>
          </span>
        </span>
      </button>
      <p className="sr-only" aria-live="polite">
        {revealed ? `Você tirou ${receiverName}.` : ""}
      </p>
      <div id="reveal-details" className="contents">
        {revealed ? children : null}
      </div>
    </>
  );
}
