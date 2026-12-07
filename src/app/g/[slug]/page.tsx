import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GroupHeader } from "@/components/GroupHeader";
import { LoadingCard, PageShell } from "@/components/PageShell";
import { SubmitButton } from "@/components/SubmitButton";
import {
  WhatsAppShareLink,
  groupInviteMessage,
} from "@/components/WhatsAppShareLink";
import {
  findGroupBySlug,
  getCurrentParticipant,
  listAvailableParticipants,
} from "@/lib/participants";
import { getAppUrl, publicGroupPath } from "@/lib/url";
import { signOutAction } from "@/app/g/[slug]/actions";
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

  const [participants, current, appUrl] = await Promise.all([
    listAvailableParticipants(group.id),
    getCurrentParticipant(slug),
    getAppUrl(),
  ]);
  const basePath = publicGroupPath(group.slug);
  const shareMessage = groupInviteMessage(group.name, `${appUrl}${basePath}`);

  const shareSection = (
    <div className="flex flex-col items-center gap-3 border-t-2 border-biscuit pt-8 text-center">
      <p className="text-[0.9375rem] text-pretty text-holly-deep">
        Falta alguém da família abrir o link?
      </p>
      <WhatsAppShareLink
        message={shareMessage}
        label="Enviar o link no WhatsApp"
        className="tin-btn-whatsapp w-full"
      />
    </div>
  );

  if (current) {
    const name = current.participant.name;

    return (
      <>
        <GroupHeader group={group} />

        <section
          className="flex flex-col items-center gap-6 text-center"
          aria-labelledby="welcome-title"
        >
          <div>
            <h1
              id="welcome-title"
              className="text-3xl font-semibold text-balance break-words text-holly sm:text-4xl"
            >
              Olá, {name}!
            </h1>
            <p className="mt-2 max-w-[30rem] text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
              Na sua área você vê quem tirou e monta a sua lista de desejos.
            </p>
          </div>

          <Link
            href={`${basePath}/minha-area`}
            className="tin-btn-primary w-full sm:w-auto sm:min-w-72"
          >
            Ir para minha área
          </Link>

          <form action={signOutAction.bind(null, group.slug)}>
            <SubmitButton
              pendingLabel="Saindo..."
              className="tin-btn-quiet text-center text-holly-deep"
            >
              Não é {name}? Trocar de pessoa
            </SubmitButton>
          </form>
        </section>

        {shareSection}
      </>
    );
  }

  const hasNames = participants.length > 0;
  const longList = participants.length > 6;

  return (
    <>
      <GroupHeader group={group} />

      <section className="flex flex-col gap-6" aria-labelledby="names-title">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1
            id="names-title"
            className="text-3xl font-semibold text-balance text-holly sm:text-4xl"
          >
            Quem é você?
          </h1>
          {hasNames && (
            <>
              <p className="text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
                Toque no seu nome para descobrir quem você tirou.
              </p>
              <Link
                href={`${basePath}/voltar`}
                className="tin-link text-[0.9375rem]"
              >
                Já escolhi meu nome
              </Link>
            </>
          )}
        </div>

        {hasNames ? (
          <NamePicker basePath={basePath} participants={participants} />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-holly bg-biscuit px-4 py-6 text-center">
            <p className="text-[1.0625rem] font-semibold text-ink">
              Todos os nomes já foram escolhidos.
            </p>
            <p className="text-[0.9375rem] leading-normal text-pretty text-holly-deep">
              Se você já escolheu o seu, entre de novo com o seu e-mail.
            </p>
            <Link
              href={`${basePath}/voltar`}
              className="tin-btn-secondary mt-1 w-full sm:w-auto"
            >
              Já escolhi meu nome
            </Link>
          </div>
        )}
      </section>

      {longList && (
        <Link href={`${basePath}/voltar`} className="tin-btn-secondary w-full">
          Já escolhi meu nome
        </Link>
      )}

      {shareSection}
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
