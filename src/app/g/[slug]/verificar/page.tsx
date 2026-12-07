import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoadingCard, NoticeCard, PageShell } from "@/components/PageShell";
import { VerifyCodeForm } from "@/components/VerifyCodeForm";
import { findActiveOtp, resendWaitSeconds } from "@/lib/otp";
import { findGroupBySlug, findParticipantInGroup } from "@/lib/participants";
import { readPendingVerification } from "@/lib/session";
import { publicGroupPath } from "@/lib/url";

export const metadata: Metadata = {
  title: "Digite o código",
};

type VerifyPageProps = PageProps<"/g/[slug]/verificar">;

const FULL_RESEND_WAIT_SECONDS = 60;

async function VerifyContent({ params, searchParams }: VerifyPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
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
  const [participant, activeOtp] =
    isClaim && pending.participantId
      ? await Promise.all([
          findParticipantInGroup(group.id, pending.participantId),
          findActiveOtp(pending.participantId),
        ])
      : [null, null];
  const resendWait =
    activeOtp && activeOtp.email === pending.email
      ? resendWaitSeconds(activeOtp.sentAt)
      : isClaim
        ? 0
        : FULL_RESEND_WAIT_SECONDS;
  const continuing = isClaim && query.continuar === "1";

  return (
    <VerifyCodeForm
      slug={group.slug}
      purpose={pending.purpose}
      participantName={participant?.name ?? null}
      email={pending.email}
      restartHref={restartHref}
      continuing={continuing}
      initialResendWait={resendWait}
    />
  );
}

export default function VerifyPage({ params, searchParams }: VerifyPageProps) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingCard />}>
        <VerifyContent params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
