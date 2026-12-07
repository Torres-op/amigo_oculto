import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ClaimForm } from "@/components/ClaimForm";
import { LoadingCard, NoticeCard, PageShell } from "@/components/PageShell";
import { findGroupBySlug, findParticipantInGroup } from "@/lib/participants";
import { readPendingVerification } from "@/lib/session";
import { publicGroupPath } from "@/lib/url";

export const metadata: Metadata = {
  title: "Confirme o seu nome",
};

type ClaimPageProps = PageProps<"/g/[slug]/entrar/[participantId]">;

async function ClaimContent({ params }: Pick<ClaimPageProps, "params">) {
  const { slug, participantId } = await params;
  await connection();

  const group = await findGroupBySlug(slug);

  if (!group) {
    notFound();
  }

  const participant = await findParticipantInGroup(group.id, participantId);

  if (!participant) {
    notFound();
  }

  const basePath = publicGroupPath(group.slug);
  const backLinks = (
    <>
      <Link href={basePath} className="tin-btn-primary w-full">
        Ver nomes disponíveis
      </Link>
      <Link
        href={`${basePath}/voltar`}
        className="tin-btn-secondary w-full"
      >
        Já escolhi meu nome
      </Link>
    </>
  );

  if (participant.claimed) {
    return (
      <NoticeCard title="Esse nome já foi escolhido" actions={backLinks}>
        <p>
          <strong>{participant.name}</strong> já confirmou a participação. Se
          for você, entre pelo botão “Já escolhi meu nome”.
        </p>
      </NoticeCard>
    );
  }

  const pending = await readPendingVerification(group.slug);
  const ownsReservation =
    pending?.purpose === "claim" &&
    pending.groupId === group.id &&
    pending.participantId === participant.id;

  if (!ownsReservation && participant.reservationActive) {
    return (
      <NoticeCard title="Alguém está confirmando esse nome" actions={backLinks}>
        <p>
          Outra pessoa escolheu <strong>{participant.name}</strong> agora há
          pouco e está confirmando o e-mail. Se não foi você, tente de novo em
          até 10 minutos ou peça para quem organizou liberar a reserva.
        </p>
      </NoticeCard>
    );
  }

  return (
    <ClaimForm
      slug={group.slug}
      participantId={participant.id}
      participantName={participant.name}
    />
  );
}

export default function ClaimPage({ params }: ClaimPageProps) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingCard />}>
        <ClaimContent params={params} />
      </Suspense>
    </PageShell>
  );
}
