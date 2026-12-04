import type { Metadata } from "next";
import Link from "next/link";
import { CreateGroupForm } from "@/components/CreateGroupForm";

export const metadata: Metadata = {
  title: "Criar amigo secreto",
};

export default function CreateGroupPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:py-12">
      <Link
        href="/"
        className="self-start text-sm font-semibold text-wine underline underline-offset-4"
      >
        Voltar
      </Link>
      <header>
        <h1 className="text-3xl font-bold text-wine">Criar amigo secreto</h1>
        <p className="mt-2 text-base leading-relaxed text-foreground/80">
          Preencha os dados abaixo. O sorteio acontece assim que você criar o
          grupo.
        </p>
      </header>
      <CreateGroupForm />
    </main>
  );
}
