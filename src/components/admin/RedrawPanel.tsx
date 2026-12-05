"use client";

import { useState, useTransition } from "react";
import { redrawAction, type AdminFormState } from "@/app/admin/[token]/actions";
import { FormMessage } from "@/components/FormMessage";
import { Spinner } from "@/components/Spinner";

interface RedrawPanelProps {
  token: string;
}

type Step = "idle" | "warning" | "final";

export function RedrawPanel({ token }: RedrawPanelProps) {
  const [step, setStep] = useState<Step>("idle");
  const [result, setResult] = useState<AdminFormState>({ status: "idle" });
  const [isPending, startTransition] = useTransition();

  function start() {
    setResult({ status: "idle" });
    setStep("warning");
  }

  function execute() {
    startTransition(async () => {
      const response = await redrawAction(token);

      setResult(response);
      setStep("idle");
    });
  }

  return (
    <section
      className="card flex flex-col gap-4 border-wine/30"
      aria-labelledby="redraw-title"
    >
      <div>
        <h2 id="redraw-title" className="text-lg font-semibold text-wine">
          Refazer sorteio
        </h2>
        <p className="mt-1 text-sm text-foreground/70">
          Sorteia tudo de novo, respeitando os pares proibidos. Use só se for
          realmente necessário.
        </p>
      </div>

      <FormMessage state={result} />

      {step === "idle" && (
        <button type="button" onClick={start} className="btn-secondary">
          Refazer sorteio
        </button>
      )}

      {step === "warning" && (
        <div className="flex flex-col gap-3 rounded-xl bg-wine/5 p-4">
          <p className="font-semibold text-wine">Atenção</p>
          <p className="text-sm">
            Todos que já viram seu amigo secreto serão avisados por e-mail de
            que ele mudou.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setStep("final")}
              className="btn-primary flex-1"
            >
              Entendi, continuar
            </button>
            <button
              type="button"
              onClick={() => setStep("idle")}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {step === "final" && (
        <div className="flex flex-col gap-3 rounded-xl bg-wine/10 p-4">
          <p className="font-semibold text-wine">
            Tem certeza? Essa ação não pode ser desfeita.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={execute}
              disabled={isPending}
              className="btn-primary flex-1"
            >
              {isPending ? (
                <>
                  <Spinner />
                  <span>Sorteando...</span>
                </>
              ) : (
                "Sim, refazer o sorteio"
              )}
            </button>
            <button
              type="button"
              onClick={() => setStep("idle")}
              disabled={isPending}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
