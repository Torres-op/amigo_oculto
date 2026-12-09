"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  cancelPendingClaimAction,
  resendCodeAction,
  verifyCodeAction,
  type EntryFormState,
} from "@/app/g/[slug]/actions";
import { FormMessage } from "@/components/FormMessage";
import { StepLine } from "@/components/GroupHeader";
import { Spinner } from "@/components/Spinner";
import { SubmitButton } from "@/components/SubmitButton";

interface VerifyCodeFormProps {
  slug: string;
  purpose: "claim" | "return";
  participantName: string | null;
  email: string;
  restartHref: string;
  continuing: boolean;
  initialResendWait: number;
}

const initialState: EntryFormState = { status: "idle" };
const RESEND_WAIT_SECONDS = 60;

function formatWait(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

function useCountdown(initialSeconds: number) {
  const [clock, setClock] = useState(() => {
    const now = Date.now();

    return { now, deadline: now + initialSeconds * 1000 };
  });
  const remaining = Math.max(
    0,
    Math.ceil((clock.deadline - clock.now) / 1000),
  );
  const running = remaining > 0;

  useEffect(() => {
    if (!running) {
      return;
    }

    const timer = window.setInterval(() => {
      setClock((current) => ({ ...current, now: Date.now() }));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running]);

  function restart(seconds: number) {
    const now = Date.now();

    setClock({ now, deadline: now + seconds * 1000 });
  }

  return { remaining, restart };
}

function ResendButton({ remaining }: { remaining: number }) {
  const { pending } = useFormStatus();
  const waiting = remaining > 0;

  return (
    <button
      type="submit"
      disabled={pending || waiting}
      aria-disabled={pending || waiting}
      className={`tin-btn-quiet gap-2 self-center ${waiting ? "cursor-not-allowed text-holly-deep no-underline hover:bg-transparent" : "text-holly-deep"}`}
    >
      {pending ? (
        <>
          <Spinner />
          <span>Enviando...</span>
        </>
      ) : (
        "Reenviar código"
      )}
    </button>
  );
}

function resendHint(isClaim: boolean, remaining: number): string {
  const check = isClaim
    ? "Confira o spam"
    : "Confira o spam e se é o mesmo e-mail que você usou na primeira vez";

  if (remaining > 0) {
    return `Não chegou? ${check}. Você pode pedir outro código em ${formatWait(remaining)}.`;
  }

  return isClaim
    ? "Não chegou? Peça outro código."
    : "Não chegou? Confira se é o mesmo e-mail que você usou na primeira vez ou peça outro código.";
}

export function VerifyCodeForm({
  slug,
  purpose,
  participantName,
  email,
  restartHref,
  continuing,
  initialResendWait,
}: VerifyCodeFormProps) {
  const [verifyState, verifyAction] = useActionState(
    verifyCodeAction.bind(null, slug),
    initialState,
  );
  const { remaining, restart } = useCountdown(initialResendWait);
  const [resendState, resendAction] = useActionState(
    async (): Promise<EntryFormState> => {
      const result = await resendCodeAction(slug);

      if (result.status === "success") {
        restart(RESEND_WAIT_SECONDS);
      } else if (result.status === "error" && result.retryAfterSeconds) {
        restart(result.retryAfterSeconds);
      }

      return result;
    },
    initialState,
  );
  const [code, setCode] = useState("");
  const codeInvalid =
    verifyState.status === "error" && verifyState.field === "code";
  const isClaim = purpose === "claim";

  return (
    <section className="flex flex-col gap-8" aria-labelledby="verify-title">
      <header className="flex flex-col items-center gap-3 text-center">
        <h1
          id="verify-title"
          className="text-3xl font-semibold text-balance text-holly sm:text-4xl"
        >
          Digite o código
        </h1>
        {isClaim && <StepLine step={3} />}
        {continuing && participantName && (
          <p className="tin-panel w-full text-[1.0625rem] leading-relaxed font-semibold text-pretty break-words text-ink">
            Você ainda não terminou de confirmar{" "}
            <strong className="text-berry">{participantName}</strong>: use o
            código que enviamos.
          </p>
        )}
        {isClaim && participantName ? (
          <p className="max-w-[32rem] text-[1.0625rem] leading-relaxed text-pretty break-words text-holly-deep">
            Para entrar como{" "}
            <strong className="text-ink">{participantName}</strong>, use o
            código de 6 números que enviamos para{" "}
            <strong className="text-ink">{email}</strong>.
          </p>
        ) : (
          <p className="max-w-[32rem] text-[1.0625rem] leading-relaxed text-pretty break-words text-holly-deep">
            Se <strong className="text-ink">{email}</strong> estiver cadastrado
            neste grupo, enviamos um código de 6 números.
          </p>
        )}
      </header>

      <form action={verifyAction} className="flex flex-col gap-5">
        <div>
          <label htmlFor="code" className="tin-field-label">
            Código de 6 números
          </label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            enterKeyHint="done"
            pattern="[0-9]{6}"
            required
            placeholder="••••••"
            autoFocus
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            aria-invalid={codeInvalid || undefined}
            aria-describedby={
              codeInvalid ? "code-hint code-message" : "code-hint"
            }
            className="tin-field-input mt-2 min-h-16 text-center indent-[0.4em] text-3xl font-semibold tracking-[0.4em] tabular-nums placeholder:font-normal"
          />
          <p
            id="code-hint"
            className="mt-2 text-[0.9375rem] leading-normal text-pretty text-holly-deep"
          >
            O código vale por 10 minutos.
          </p>
        </div>

        <div id="code-message" className="empty:hidden">
          <FormMessage state={verifyState} />
        </div>

        <SubmitButton pendingLabel="Conferindo...">
          {isClaim ? "Ver quem eu tirei" : "Entrar"}
        </SubmitButton>
      </form>

      <div className="flex flex-col items-center gap-2 border-t-2 border-biscuit pt-8 text-center">
        <form
          action={resendAction}
          className="flex w-full flex-col items-center gap-2"
        >
          <p className="text-[0.9375rem] leading-normal text-pretty text-holly-deep tabular-nums">
            {resendHint(isClaim, remaining)}
          </p>
          <div className="w-full empty:hidden">
            <FormMessage state={resendState} />
          </div>
          <ResendButton remaining={remaining} />
        </form>
        <Link href={restartHref} className="tin-link-block text-[0.9375rem]">
          Usar outro e-mail
        </Link>
        {isClaim && participantName && (
          <form action={cancelPendingClaimAction.bind(null, slug)}>
            <SubmitButton
              pendingLabel="Liberando o nome..."
              className="tin-btn-quiet text-center break-words text-holly-deep"
            >
              Não sou {participantName}
            </SubmitButton>
          </form>
        )}
      </div>
    </section>
  );
}
