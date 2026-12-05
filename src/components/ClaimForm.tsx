"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  requestClaimCodeAction,
  type EntryFormState,
} from "@/app/g/[slug]/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";

interface ClaimFormProps {
  slug: string;
  participantId: string;
  participantName: string;
}

const initialState: EntryFormState = { status: "idle" };

export function ClaimForm({
  slug,
  participantId,
  participantName,
}: ClaimFormProps) {
  const [state, formAction] = useActionState(
    requestClaimCodeAction.bind(null, slug, participantId),
    initialState,
  );

  return (
    <section className="flex flex-col gap-6" aria-labelledby="claim-title">
      <div className="card border-gold/60 bg-gold-soft/40 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-gold-dark">
          Confirme quem é você
        </p>
        <h1 id="claim-title" className="mt-3 text-3xl font-bold text-wine">
          Você é {participantName}?
        </h1>
        <p className="mt-3 text-base leading-relaxed text-foreground/80">
          Depois de confirmar, você verá quem tirou e esse nome sai da lista.
          Só continue se você for mesmo <strong>{participantName}</strong>.
        </p>
      </div>

      <form action={formAction} className="card flex flex-col gap-4">
        <div>
          <label htmlFor="email" className="field-label">
            Seu e-mail
          </label>
          <p className="mt-1 text-sm text-foreground/70">
            Vamos enviar um código de 6 números para confirmar. Use um e-mail
            que você acessa no celular.
          </p>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            placeholder="voce@exemplo.com"
            className="field-input mt-3"
          />
        </div>

        <FormMessage state={state} />

        <SubmitButton pendingLabel="Enviando código...">
          Sim, sou {participantName}
        </SubmitButton>
        <Link href={`/g/${slug}`} className="btn-secondary">
          Não sou eu, voltar
        </Link>
      </form>
    </section>
  );
}
