"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  requestReturnCodeAction,
  type EntryFormState,
} from "@/app/g/[slug]/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";

interface ReturnFormProps {
  slug: string;
}

const initialState: EntryFormState = { status: "idle" };

export function ReturnForm({ slug }: ReturnFormProps) {
  const [state, formAction] = useActionState(
    requestReturnCodeAction.bind(null, slug),
    initialState,
  );

  return (
    <section className="flex flex-col gap-8" aria-labelledby="return-title">
      <header className="flex flex-col items-center gap-3 text-center">
        <h1
          id="return-title"
          className="text-3xl font-semibold text-balance text-berry sm:text-4xl"
        >
          Já escolhi meu nome
        </h1>
        <p className="max-w-[32rem] text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
          Informe o e-mail que você usou quando escolheu o seu nome. Vamos
          enviar um código para você entrar de novo.
        </p>
      </header>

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
            className="tin-field-input mt-2"
          />
        </div>

        <FormMessage state={state} />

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
