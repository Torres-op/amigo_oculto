"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CopyButton } from "@/components/CopyButton";
import { DRAFT_STORAGE_KEY } from "@/lib/draft";
import {
  WhatsAppShareLink,
  groupInviteMessage,
} from "@/components/WhatsAppShareLink";
import { LinkField } from "@/components/admin/LinkField";

interface GroupCreatedSuccessProps {
  groupName: string;
  publicUrl: string;
  adminUrl: string;
  closeHref: string;
  focusAfterCloseId: string;
  emailSent: boolean;
}

function Sparkle({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 fill-tinsel ${className}`}
    >
      <path d="M12 0c.9 6.4 4.7 10.2 12 12-7.3 1.8-11.1 5.6-12 12-.9-6.4-4.7-10.2-12-12C7.3 10.2 11.1 6.4 12 0Z" />
    </svg>
  );
}

function MailIcon() {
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
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="m4.5 7 7.5 6 7.5-6" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0"
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

function StepNumber({ value, tone }: { value: number; tone: "berry" | "holly" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full font-display text-lg leading-none text-snow tabular-nums ${tone === "berry" ? "bg-berry" : "bg-holly"}`}
    >
      {value}
    </span>
  );
}

function StepTitle({
  value,
  tone,
  children,
}: {
  value: number;
  tone: "berry" | "holly";
  children: string;
}) {
  return (
    <h2
      className={`flex items-center gap-2.5 text-xl font-semibold text-balance ${tone === "berry" ? "text-berry" : "text-holly"}`}
    >
      <StepNumber value={value} tone={tone} />
      <span>
        <span className="sr-only">{value}. </span>
        {children}
      </span>
    </h2>
  );
}

function clearDraft() {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {}
}

export function GroupCreatedSuccess({
  groupName,
  publicUrl,
  adminUrl,
  closeHref,
  focusAfterCloseId,
  emailSent,
}: GroupCreatedSuccessProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const closingRef = useRef(false);
  const shareMessage = groupInviteMessage(groupName, publicUrl);
  const selfMessage = `Meu link de organizador do amigo secreto ${groupName} (não compartilhe): ${adminUrl}`;

  useEffect(() => {
    clearDraft();
    titleRef.current?.focus();

    return () => {
      if (!closingRef.current) {
        return;
      }

      window.setTimeout(() => {
        document.getElementById(focusAfterCloseId)?.focus();
      }, 0);
    };
  }, [focusAfterCloseId]);

  return (
    <section className="flex flex-col gap-8" aria-labelledby="success-title">
      <header className="flex flex-col items-center gap-3 text-center">
        <h1
          ref={titleRef}
          id="success-title"
          tabIndex={-1}
          className="flex items-center gap-3 text-3xl font-semibold text-berry outline-none sm:text-4xl"
        >
          <Sparkle className="size-4 -rotate-12 sm:size-5" />
          Tudo pronto!
          <Sparkle className="size-5 rotate-6 sm:size-6" />
        </h1>
        <p className="max-w-[34rem] text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
          O amigo secreto <strong className="text-ink">{groupName}</strong> foi
          criado e o sorteio já foi feito. Agora são três passos.
        </p>
      </header>

      <ol className="flex flex-col gap-5">
        <li className="tin-panel-alert flex flex-col gap-4">
          <div>
            <StepTitle value={1} tone="berry">
              Guarde seu link de organizador
            </StepTitle>
            <p className="mt-2 text-[0.9375rem] leading-normal text-pretty text-ink">
              <strong className="text-berry">
                O endereço desta página é o seu link de organizador.
              </strong>{" "}
              Salve nos favoritos ou mande para você mesmo, e não compartilhe
              com ninguém. É por ele que você volta a este painel.
            </p>
            {emailSent && (
              <p className="mt-3 flex items-start gap-2 text-[0.9375rem] font-semibold text-pretty text-holly-deep">
                <MailIcon />
                Também mandamos o link para o seu e-mail.
              </p>
            )}
          </div>
          <LinkField value={adminUrl} label="Seu link secreto de organizador" />
          <div className="flex flex-col gap-3 sm:flex-row">
            <CopyButton
              value={adminUrl}
              label="Copiar link de organizador"
              className="tin-btn-berry sm:flex-1"
            />
            <WhatsAppShareLink
              message={selfMessage}
              label="Mandar para mim"
              className="tin-btn-berry text-center sm:flex-1"
            />
          </div>
        </li>

        <li className="tin-panel flex flex-col gap-4">
          <div>
            <StepTitle value={2} tone="holly">
              Chame a família
            </StepTitle>
            <p className="mt-2 text-[0.9375rem] leading-normal text-pretty text-holly-deep">
              Mande este link no grupo da família. Cada pessoa abre, escolhe o
              próprio nome e descobre quem tirou.
            </p>
          </div>
          <LinkField value={publicUrl} label="Link para a família" />
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <CopyButton
              value={publicUrl}
              label="Copiar link"
              className="tin-btn-secondary"
            />
            <WhatsAppShareLink message={shareMessage} />
          </div>
        </li>

        <li className="tin-panel flex flex-col gap-3">
          <StepTitle value={3} tone="holly">
            Escolha o seu nome
          </StepTitle>
          <p className="text-[0.9375rem] leading-normal text-pretty text-holly-deep">
            Você também participa. Abra o link da família, escolha o seu nome e
            veja quem você tirou.
          </p>
          <a
            href={publicUrl}
            className="tin-link-block gap-1.5 self-start text-[0.9375rem]"
          >
            Abrir o link e escolher meu nome
            <ArrowIcon />
          </a>
        </li>
      </ol>

      <Link
        href={closeHref}
        replace
        onClick={() => {
          closingRef.current = true;
        }}
        className="tin-link-block self-center text-[0.9375rem]"
      >
        Fechar aviso
      </Link>
    </section>
  );
}
