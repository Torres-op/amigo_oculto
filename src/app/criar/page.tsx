import type { Metadata } from "next";
import Link from "next/link";
import { CreateGroupForm } from "@/components/CreateGroupForm";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Criar amigo secreto",
};

export default function CreateGroupPage() {
  return (
    <PageShell>
      <CreateGroupForm
        header={
          <>
            <Link
              href="/"
              className="tin-link inline-flex items-center gap-1.5 self-start text-[0.9375rem]"
            >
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
                <path d="M15 5l-7 7 7 7" />
              </svg>
              Voltar ao início
            </Link>
            <header>
              <h1 className="text-3xl font-semibold text-balance text-holly sm:text-4xl">
                Criar amigo secreto
              </h1>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
                Preencha os dados abaixo. O sorteio acontece assim que você
                criar o grupo.
              </p>
            </header>
          </>
        }
      />
    </PageShell>
  );
}
