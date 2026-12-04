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
    <section className="flex flex-col gap-6" aria-labelledby="return-title">
      <header className="text-center">
        <h1 id="return-title" className="text-3xl font-bold text-wine">
          Já escolhi meu nome
        </h1>
        <p className="mt-3 text-base leading-relaxed text-foreground/80">
          Informe o e-mail que você usou quando escolheu o seu nome. Vamos
          enviar um código para você entrar de novo.
        </p>
      </header>

      <form action={formAction} className="card flex flex-col gap-4">
        <div>
          <label htmlFor="email" className="field-label">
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
            className="field-input mt-2"
          />
        </div>

        <FormMessage state={state} />

        <SubmitButton pendingLabel="Enviando código...">
          Enviar código
        </SubmitButton>
        <Link href={`/g/${slug}`} className="btn-secondary">
          Voltar
        </Link>
      </form>
    </section>
  );
}
