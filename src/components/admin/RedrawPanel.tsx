"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { redrawAction, type AdminFormState } from "@/app/admin/[token]/actions";
import { FormMessage } from "@/components/FormMessage";
import { Spinner } from "@/components/Spinner";

interface RedrawPanelProps {
  token: string;
}

type Step = "idle" | "warning" | "final";

type FocusRequest = "step" | "start" | "result" | null;

function RedrawIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6 shrink-0"
    >
      <path d="M4 12a8 8 0 0 1 13.66-5.66L20 8.5" />
      <path d="M20 3.5v5h-5" />
      <path d="M20 12a8 8 0 0 1-13.66 5.66L4 15.5" />
      <path d="M4 20.5v-5h5" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5 size-5 shrink-0"
    >
      <path d="M12 3.5 2.5 20h19L12 3.5Z" />
      <path d="M12 10v4.5" />
      <path d="M12 17.25h.01" />
    </svg>
  );
}

export function RedrawPanel({ token }: RedrawPanelProps) {
  const [step, setStep] = useState<Step>("idle");
  const [result, setResult] = useState<AdminFormState>({ status: "idle" });
  const [isPending, startTransition] = useTransition();
  const startRef = useRef<HTMLButtonElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const focusRequestRef = useRef<FocusRequest>(null);

  useEffect(() => {
    const request = focusRequestRef.current;

    if (!request) {
      return;
    }

    focusRequestRef.current = null;

    const target = {
      step: stepRef,
      start: startRef,
      result: resultRef,
    }[request].current;

    target?.focus();
  }, [step, result]);

  function goTo(next: Step) {
    focusRequestRef.current = next === "idle" ? "start" : "step";
    setStep(next);
  }

  function start() {
    setResult({ status: "idle" });
    goTo("warning");
  }

  function execute() {
    startTransition(async () => {
      const response = await redrawAction(token);

      focusRequestRef.current = "result";
      setResult(response);
      setStep("idle");
    });
  }

  return (
    <section
      className="tin-panel-alert flex flex-col gap-4"
      aria-labelledby="redraw-title"
    >
      <div>
        <h2
          id="redraw-title"
          className="flex items-center gap-2 text-2xl font-semibold text-balance text-berry"
        >
          <RedrawIcon />
          Refazer sorteio
        </h2>
        <p className="mt-2 text-[0.9375rem] leading-normal text-pretty text-ink">
          Sorteia tudo de novo, respeitando os pares proibidos. Use só se for
          realmente necessário. Por exemplo, se alguém viu o amigo secreto de
          outra pessoa.
        </p>
      </div>

      {result.status !== "idle" && (
        <div ref={resultRef} tabIndex={-1} className="rounded-xl outline-none">
          <FormMessage state={result} />
        </div>
      )}

      {step === "idle" && (
        <button
          ref={startRef}
          type="button"
          onClick={start}
          className="tin-btn-berry sm:self-start"
        >
          Refazer sorteio
        </button>
      )}

      {step === "warning" && (
        <div
          ref={stepRef}
          tabIndex={-1}
          role="group"
          aria-labelledby="redraw-warning-title"
          aria-describedby="redraw-warning-text"
          className="flex flex-col gap-3 rounded-xl bg-biscuit p-4 tin-focus"
        >
          <p
            id="redraw-warning-title"
            className="flex items-start gap-2 font-semibold text-berry"
          >
            <WarningIcon />
            Atenção
          </p>
          <p
            id="redraw-warning-text"
            className="text-[0.9375rem] leading-normal text-pretty text-ink"
          >
            Todos que já viram seu amigo secreto serão avisados por e-mail de
            que ele mudou.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => goTo("final")}
              className="tin-btn-berry flex-1"
            >
              Entendi, continuar
            </button>
            <button
              type="button"
              onClick={() => goTo("idle")}
              className="tin-btn-secondary flex-1"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {step === "final" && (
        <div
          ref={stepRef}
          tabIndex={-1}
          role="group"
          aria-labelledby="redraw-final-title"
          className="flex flex-col gap-3 rounded-xl bg-biscuit p-4 tin-focus"
        >
          <p
            id="redraw-final-title"
            className="flex items-start gap-2 font-semibold text-pretty text-berry"
          >
            <WarningIcon />
            Tem certeza? Essa ação não pode ser desfeita.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={execute}
              disabled={isPending}
              className="tin-btn-primary flex-1"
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
              onClick={() => goTo("idle")}
              disabled={isPending}
              className="tin-btn-secondary flex-1 disabled:cursor-not-allowed"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
