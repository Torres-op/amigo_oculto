"use client";

import Link from "next/link";
import { useActionState } from "react";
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

  return (
    <section className="flex flex-col gap-6" aria-labelledby="verify-title">
      <header className="text-center">
        <h1 id="verify-title" className="text-3xl font-bold text-wine">
          Digite o código
        </h1>
        <p className="mt-3 text-base leading-relaxed text-foreground/80">
          {description}
        </p>
      </header>

      <form action={verifyAction} className="card flex flex-col gap-4">
        <div>
          <label htmlFor="code" className="field-label">
            Código de 6 números
          </label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={7}
            required
            placeholder="000000"
            className="field-input mt-2 text-center font-mono text-2xl tracking-[0.5em]"
          />
          <p className="mt-2 text-sm text-foreground/70">
            O código vale por 10 minutos. Confira também a caixa de spam.
          </p>
        </div>

        <FormMessage state={verifyState} />

        <SubmitButton pendingLabel="Conferindo...">Entrar</SubmitButton>
      </form>

      <form action={resendAction} className="flex flex-col gap-3">
        <FormMessage state={resendState} />
        <SubmitButton pendingLabel="Enviando..." className="btn-secondary w-full">
          Reenviar código
        </SubmitButton>
        <Link
          href={restartHref}
          className="self-center text-sm font-semibold text-wine underline underline-offset-4"
        >
          Usar outro e-mail
        </Link>
      </form>
    </section>
  );
}
