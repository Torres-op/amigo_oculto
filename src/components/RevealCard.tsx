"use client";

import { useState } from "react";

interface RevealCardProps {
  receiverName: string;
}

export function RevealCard({ receiverName }: RevealCardProps) {
  const [revealed, setRevealed] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setRevealed((current) => !current)}
      aria-pressed={revealed}
      aria-label={
        revealed
          ? `Você tirou ${receiverName}. Toque para esconder.`
          : "Toque para revelar quem você tirou"
      }
      className="group block w-full perspective-distant focus-visible:outline-none"
    >
      <span
        className={`relative grid min-h-52 w-full transition-transform duration-700 transform-3d motion-reduce:transition-none ${revealed ? "rotate-y-180" : ""}`}
      >
        <span className="col-start-1 row-start-1 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-gold/60 bg-wine p-6 text-white shadow-md backface-hidden group-focus-visible:ring-4 group-focus-visible:ring-gold/50">
          <span className="text-sm font-semibold uppercase tracking-widest text-gold-soft">
            Seu amigo secreto
          </span>
          <span className="text-2xl font-bold">Toque para revelar</span>
          <span className="text-sm text-white/80">
            Confira se ninguém está olhando
          </span>
        </span>
        <span className="col-start-1 row-start-1 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-gold/60 bg-white p-6 shadow-md rotate-y-180 backface-hidden group-focus-visible:ring-4 group-focus-visible:ring-gold/50">
          <span className="text-sm font-semibold uppercase tracking-widest text-gold-dark">
            Você tirou
          </span>
          <span className="text-4xl font-bold break-words text-wine">
            {receiverName}
          </span>
          <span className="text-sm text-foreground/70">
            Toque para esconder
          </span>
        </span>
      </span>
    </button>
  );
}
