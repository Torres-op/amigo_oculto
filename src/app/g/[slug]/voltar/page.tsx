import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoadingCard, PageShell } from "@/components/PageShell";
import { ReturnForm } from "@/components/ReturnForm";
import { findGroupBySlug } from "@/lib/participants";

export const metadata: Metadata = {
  title: "Já escolhi meu nome",
};

type ReturnPageProps = PageProps<"/g/[slug]/voltar">;

async function ReturnContent({ params }: Pick<ReturnPageProps, "params">) {
  const { slug } = await params;
  await connection();

  const group = await findGroupBySlug(slug);

  if (!group) {
    notFound();
  }

  return <ReturnForm slug={group.slug} />;
}

export default function ReturnPage({ params }: ReturnPageProps) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingCard />}>
        <ReturnContent params={params} />
      </Suspense>
    </PageShell>
  );
}
