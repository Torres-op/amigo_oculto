import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoadingCard, PageShell } from "@/components/PageShell";
import { ReturnForm } from "@/components/ReturnForm";
import { findGroupBySlug } from "@/lib/participants";

export const metadata: Metadata = {
  title: "Entrar de novo",
};

type ReturnPageProps = PageProps<"/g/[slug]/voltar">;

async function ReturnContent({ params, searchParams }: ReturnPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  await connection();

  const group = await findGroupBySlug(slug);

  if (!group) {
    notFound();
  }

  return (
    <ReturnForm slug={group.slug} fromMyArea={query.de === "minha-area"} />
  );
}

export default function ReturnPage({ params, searchParams }: ReturnPageProps) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingCard />}>
        <ReturnContent params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
