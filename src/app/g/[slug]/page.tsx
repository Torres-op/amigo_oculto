import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GroupHeader } from "@/components/GroupHeader";
import { LoadingCard, PageShell } from "@/components/PageShell";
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

  return (
    <>
      <GroupHeader group={group} />

      {current && (
        <div className="tin-panel flex flex-col items-center gap-4 text-center">
          <p className="text-[1.0625rem] text-pretty text-holly-deep">
            Você entrou como{" "}
            <strong className="text-ink">{current.participant.name}</strong>.
          </p>
          <Link
            href={`${basePath}/minha-area`}
            className="tin-btn-primary w-full sm:w-auto"
          >
            Ir para minha área
          </Link>
        </div>
      )}

      <section className="flex flex-col gap-5" aria-labelledby="names-title">
        <div className="text-center">
          <h1
            id="names-title"
            className="text-3xl font-semibold text-balance text-holly sm:text-4xl"
          >
            Quem é você?
          </h1>
          <p className="mt-2 text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
            Toque no seu nome para descobrir quem você tirou.
          </p>
        </div>

        {participants.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {participants.map((participant) => (
              <li key={participant.id}>
                <Link
                  href={`${basePath}/entrar/${participant.id}`}
                  className="tin-btn min-h-14 w-full border-2 border-berry bg-snow px-4 py-3 text-center text-lg text-balance break-words text-berry shadow-step-berry hover:bg-biscuit active:shadow-none"
                >
                  {participant.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col gap-1 rounded-2xl border-2 border-dashed border-holly bg-biscuit px-4 py-6 text-center">
            <p className="text-[1.0625rem] font-semibold text-ink">
              Todos os nomes já foram escolhidos.
            </p>
            <p className="text-[0.9375rem] leading-normal text-pretty text-holly-deep">
              Se você já escolheu o seu, entre pelo botão “Já escolhi meu nome”
              logo abaixo.
            </p>
          </div>
        )}
      </section>

      <Link href={`${basePath}/voltar`} className="tin-btn-secondary w-full">
        Já escolhi meu nome
      </Link>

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
