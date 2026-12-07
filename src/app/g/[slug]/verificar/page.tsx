import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoadingCard, NoticeCard, PageShell } from "@/components/PageShell";
import { VerifyCodeForm } from "@/components/VerifyCodeForm";
import { findGroupBySlug } from "@/lib/participants";
import { readPendingVerification } from "@/lib/session";
import { publicGroupPath } from "@/lib/url";

export const metadata: Metadata = {
  title: "Digite o código",
};

type VerifyPageProps = PageProps<"/g/[slug]/verificar">;

async function VerifyContent({ params }: Pick<VerifyPageProps, "params">) {
  const { slug } = await params;
  await connection();

  const group = await findGroupBySlug(slug);

  if (!group) {
    notFound();
  }

  const basePath = publicGroupPath(group.slug);
  const pending = await readPendingVerification(group.slug);

  if (!pending || pending.groupId !== group.id) {
    return (
      <NoticeCard
        title="Nenhum código pendente"
        actions={
          <>
            <Link href={basePath} className="tin-btn-primary w-full">
              Escolher meu nome
            </Link>
            <Link
              href={`${basePath}/voltar`}
              className="tin-btn-secondary w-full"
            >
              Já escolhi meu nome
            </Link>
          </>
        }
      >
        <p>
          Seu pedido de código expirou ou ainda não foi feito. Comece de novo
          pelo link do grupo.
        </p>
      </NoticeCard>
    );
  }

  const isClaim = pending.purpose === "claim";
  const restartHref =
    isClaim && pending.participantId
      ? `${basePath}/entrar/${pending.participantId}`
      : `${basePath}/voltar`;
  const description = isClaim
    ? `Enviamos um código de 6 números para ${pending.email}.`
    : `Se ${pending.email} estiver cadastrado neste grupo, enviamos um código de 6 números.`;

  return (
    <VerifyCodeForm
      slug={group.slug}
      description={description}
      restartHref={restartHref}
    />
  );
}

export default function VerifyPage({ params }: VerifyPageProps) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingCard />}>
        <VerifyContent params={params} />
      </Suspense>
    </PageShell>
  );
}
