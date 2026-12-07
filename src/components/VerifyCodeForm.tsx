"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  resendCodeAction,
  verifyCodeAction,
  type EntryFormState,
} from "@/app/g/[slug]/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";

interface VerifyCodeFormProps {
  slug: string;
  purpose: "claim" | "return";
  participantName: string | null;
  email: string;
  restartHref: string;
}

const initialState: EntryFormState = { status: "idle" };

export function VerifyCodeForm({
  slug,
  purpose,
  participantName,
  email,
  restartHref,
}: VerifyCodeFormProps) {
  const [verifyState, verifyAction] = useActionState(
    verifyCodeAction.bind(null, slug),
    initialState,
  );
  const [resendState, resendAction] = useActionState(
    resendCodeAction.bind(null, slug),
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
        {isClaim && (
          <p className="flex flex-col items-center gap-1.5 text-[0.9375rem] font-semibold text-balance text-holly-deep">
            <span aria-hidden="true" className="flex gap-1">
              <span className="size-2.5 rounded-full bg-holly" />
              <span className="size-2.5 rounded-full bg-holly" />
              <span className="size-2.5 rounded-full bg-holly" />
            </span>
            Passo 3 de 3: o último antes de descobrir quem você tirou.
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
            O código vale por 10 minutos. Confira também a caixa de spam.
          </p>
        </div>

        <div id="code-message" className="empty:hidden">
          <FormMessage state={verifyState} />
        </div>

        <SubmitButton pendingLabel="Conferindo...">Entrar</SubmitButton>
      </form>

      <form
        action={resendAction}
        className="flex flex-col gap-4 border-t-2 border-biscuit pt-8"
      >
        {!isClaim && (
          <p className="text-center text-[0.9375rem] leading-normal text-pretty text-holly-deep">
            Não chegou? Confira se é o mesmo e-mail que você usou na primeira
            vez.
          </p>
        )}
        <FormMessage state={resendState} />
        <SubmitButton
          pendingLabel="Enviando..."
          className="tin-btn-secondary w-full"
        >
          Reenviar código
        </SubmitButton>
        <Link
          href={restartHref}
          className="tin-link self-center text-[0.9375rem]"
        >
          Usar outro e-mail
        </Link>
      </form>
    </section>
  );
}
