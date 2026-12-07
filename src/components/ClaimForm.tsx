"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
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
  const [email, setEmail] = useState("");
  const emailInvalid = state.status === "error" && state.field === "email";

  return (
    <section className="flex flex-col gap-8" aria-labelledby="claim-title">
      <div className="tin-panel-alert flex flex-col items-center gap-3 px-5 py-7 text-center sm:px-8 sm:py-9">
        <h1
          id="claim-title"
          className="text-4xl font-semibold text-balance break-words text-berry sm:text-5xl"
        >
          Você é {participantName}?
        </h1>
        <p className="max-w-[30rem] text-[1.0625rem] leading-relaxed text-pretty text-ink">
          Depois de confirmar, você verá quem tirou e esse nome sai da lista.
          Só continue se você for mesmo{" "}
          <strong className="text-berry">{participantName}</strong>.
        </p>
      </div>

      <form action={formAction} className="flex flex-col gap-5">
        <div>
          <label htmlFor="email" className="tin-field-label">
            Seu e-mail
          </label>
          <p
            id="email-hint"
            className="mt-1 text-[0.9375rem] leading-normal text-pretty text-holly-deep"
          >
            Vamos enviar um código de 6 números para confirmar. Use um e-mail
            que você acessa no celular. Cada pessoa usa um e-mail diferente.
          </p>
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
              emailInvalid ? "email-hint claim-message" : "email-hint"
            }
            className="tin-field-input mt-3"
          />
        </div>

        <div id="claim-message" className="empty:hidden">
          <FormMessage state={state} />
        </div>

        <div className="flex flex-col gap-4 pt-1">
          <p className="flex flex-col items-center gap-1.5 text-center text-[0.9375rem] font-semibold text-balance text-holly-deep">
            <span aria-hidden="true" className="flex gap-1">
              <span className="size-2.5 rounded-full bg-holly" />
              <span className="size-2.5 rounded-full bg-holly" />
              <span className="size-2.5 rounded-full border-2 border-holly" />
            </span>
            Passo 2 de 3: depois é só digitar o código do e-mail.
          </p>
          <SubmitButton pendingLabel="Enviando código...">
            Sim, sou {participantName}
          </SubmitButton>
          <Link href={`/g/${slug}`} className="tin-btn-secondary w-full">
            Não sou eu, voltar
          </Link>
        </div>
      </form>
    </section>
  );
}
