"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  requestReturnCodeAction,
  type EntryFormState,
} from "@/app/g/[slug]/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";

interface ReturnFormProps {
  slug: string;
  fromMyArea: boolean;
}

const initialState: EntryFormState = { status: "idle" };

export function ReturnForm({ slug, fromMyArea }: ReturnFormProps) {
  const [state, formAction] = useActionState(
    requestReturnCodeAction.bind(null, slug),
    initialState,
  );
  const [email, setEmail] = useState("");
  const emailInvalid = state.status === "error" && state.field === "email";

  return (
    <section className="flex flex-col gap-8" aria-labelledby="return-title">
      <header className="flex flex-col items-center gap-3 text-center">
        <h1
          id="return-title"
          className="text-3xl font-semibold text-balance text-holly sm:text-4xl"
        >
          Entrar de novo
        </h1>
        <p className="max-w-[32rem] text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
          Informe o e-mail que você usou quando escolheu o seu nome. Vamos
          enviar um código para você entrar de novo.
        </p>
      </header>

      {fromMyArea && (
        <p className="tin-panel text-center text-[1.0625rem] leading-relaxed font-semibold text-pretty text-ink">
          Para abrir sua área neste navegador, confirme seu e-mail.
        </p>
      )}

      <form action={formAction} className="flex flex-col gap-5">
        <div>
          <label htmlFor="email" className="tin-field-label">
            Seu e-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={emailInvalid || undefined}
            aria-describedby={
              emailInvalid ? "email-help return-message" : "email-help"
            }
            className="tin-field-input mt-2"
          />
          <p
            id="email-help"
            className="mt-2 text-[0.9375rem] leading-normal text-pretty text-holly-deep"
          >
            Não lembra qual e-mail usou? Peça para quem organizou liberar o seu
            nome.
          </p>
        </div>

        <div id="return-message" className="empty:hidden">
          <FormMessage state={state} />
        </div>

        <div className="flex flex-col gap-4 pt-1">
          <SubmitButton pendingLabel="Enviando código...">
            Enviar código
          </SubmitButton>
          <Link href={`/g/${slug}`} className="tin-btn-secondary w-full">
            Voltar
          </Link>
        </div>
      </form>
    </section>
  );
}
