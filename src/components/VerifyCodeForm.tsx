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
  description: string;
  restartHref: string;
}

const initialState: EntryFormState = { status: "idle" };

export function VerifyCodeForm({
  slug,
  description,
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

  return (
    <section className="flex flex-col gap-8" aria-labelledby="verify-title">
      <header className="flex flex-col items-center gap-3 text-center">
        <h1
          id="verify-title"
          className="text-3xl font-semibold text-balance text-berry sm:text-4xl"
        >
          Digite o código
        </h1>
        <p className="max-w-[32rem] text-[1.0625rem] leading-relaxed text-pretty break-words text-holly-deep">
          {description}
        </p>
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
            placeholder="000000"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            aria-describedby="code-hint"
            className="tin-field-input mt-2 min-h-16 text-center indent-[0.4em] text-3xl font-semibold tracking-[0.4em] tabular-nums placeholder:font-normal"
          />
          <p
            id="code-hint"
            className="mt-2 text-[0.9375rem] leading-normal text-pretty text-holly-deep"
          >
            O código vale por 10 minutos. Confira também a caixa de spam.
          </p>
        </div>

        <FormMessage state={verifyState} />

        <SubmitButton pendingLabel="Conferindo...">Entrar</SubmitButton>
      </form>

      <form
        action={resendAction}
        className="flex flex-col gap-4 border-t-2 border-biscuit pt-8"
      >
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
