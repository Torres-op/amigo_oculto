import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GroupHeader, StepLine } from "@/components/GroupHeader";
import { LoadingCard, PageShell } from "@/components/PageShell";
import { SubmitButton } from "@/components/SubmitButton";
import {
  WhatsAppShareLink,
  groupInviteMessage,
} from "@/components/WhatsAppShareLink";
import {
  findGroupBySlug,
  findPendingClaimParticipant,
  getCurrentParticipant,
  listParticipantEntries,
} from "@/lib/participants";
import { readPendingVerification } from "@/lib/session";
import { getAppUrl, publicGroupPath } from "@/lib/url";
import { cancelPendingClaimAction } from "@/app/g/[slug]/actions";
import { NamePicker } from "./NamePicker";

export const metadata: Metadata = {
  title: "Escolha o seu nome",
};

async function GroupContent({ params }: Pick<PageProps<"/g/[slug]">, "params">) {
  const { slug } = await params;
  await connection();

  const group = await findGroupBySlug(slug);

  if (!group) {
    notFound();
  }

  const basePath = publicGroupPath(group.slug);

  if (await getCurrentParticipant(slug)) {
    redirect(`${basePath}/minha-area`);
  }

  const [participants, pending, appUrl] = await Promise.all([
    listParticipantEntries(group.id),
    readPendingVerification(group.slug),
    getAppUrl(),
  ]);
  const pendingClaim = await findPendingClaimParticipant(group.id, pending);
  const shareMessage = groupInviteMessage(group.name, `${appUrl}${basePath}`);
  const hasNames = participants.some(
    (participant) => participant.status === "available",
  );
  const listHeading = pendingClaim ? (
    <h2
      id="names-title"
      className="text-2xl font-semibold text-balance break-words text-holly sm:text-3xl"
    >
      Não é {pendingClaim.name}? Escolha seu nome
    </h2>
  ) : (
    <h1
      id="names-title"
      className="text-3xl font-semibold text-balance text-holly sm:text-4xl"
    >
      Quem é você?
    </h1>
  );

  return (
    <>
      {pendingClaim && (
        <section
          className="tin-panel flex flex-col items-center gap-4 px-5 py-6 text-center sm:px-8 sm:py-8"
          aria-labelledby="pending-claim-title"
        >
          <div className="flex flex-col items-center gap-3">
            <h1
              id="pending-claim-title"
              className="text-3xl font-semibold text-balance text-holly sm:text-4xl"
            >
              Continue de onde parou
            </h1>
            <StepLine step={3} />
          </div>
          <p className="text-[1.0625rem] leading-relaxed text-pretty break-words text-ink">
            Você estava confirmando{" "}
            <strong className="text-berry">{pendingClaim.name}</strong>.
          </p>
          <div className="flex w-full flex-col items-center gap-2">
            <Link
              href={`${basePath}/verificar`}
              className="tin-btn-primary w-full sm:w-auto sm:min-w-72"
            >
              Digitar o código
            </Link>
            <form action={cancelPendingClaimAction.bind(null, group.slug)}>
              <SubmitButton
                pendingLabel="Liberando o nome..."
                className="tin-btn-quiet text-center break-words text-holly-deep"
              >
                Não sou {pendingClaim.name}
              </SubmitButton>
            </form>
          </div>
        </section>
      )}

      <section className="flex flex-col gap-6" aria-labelledby="names-title">
        <header className="flex flex-col items-center gap-3 text-center">
          {listHeading}
          {hasNames && !pendingClaim && <StepLine step={1} />}
          <GroupHeader group={group} />
          {hasNames && !pendingClaim && (
            <p className="text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
              Escolha o seu nome para descobrir quem você tirou.
            </p>
          )}
        </header>

        {hasNames ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-full">
              <NamePicker basePath={basePath} participants={participants} />
            </div>
            <Link
              href={`${basePath}/voltar`}
              className="tin-link-block text-[0.9375rem]"
            >
              Já escolhi meu nome
            </Link>
          </div>
        ) : (
          <div className="tin-empty flex flex-col items-center gap-3">
            <p className="text-[1.0625rem] font-semibold text-ink">
              Todos os nomes já foram escolhidos.
            </p>
            <p>Se você já escolheu o seu, entre de novo com o seu e-mail.</p>
            <Link
              href={`${basePath}/voltar`}
              className="tin-btn-secondary mt-1 w-full sm:w-auto"
            >
              Já escolhi meu nome
            </Link>
          </div>
        )}
      </section>

      <div className="flex flex-col items-center gap-3 border-t-2 border-biscuit pt-8 text-center">
        <p className="text-[0.9375rem] text-pretty text-holly-deep">
          Falta alguém da família abrir o link?
        </p>
        <WhatsAppShareLink
          message={shareMessage}
          className="tin-btn-secondary w-full"
        />
      </div>
    </>
  );
}

export default function GroupPage({ params }: PageProps<"/g/[slug]">) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingCard />}>
        <GroupContent params={params} />
      </Suspense>
    </PageShell>
  );
}
