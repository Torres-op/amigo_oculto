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
        <div className="card flex flex-col gap-3 border-pine/30 bg-pine/5 text-center">
          <p>
            Você entrou como <strong>{current.participant.name}</strong>.
          </p>
          <Link href={`${basePath}/minha-area`} className="btn-whatsapp">
            Ir para minha área
          </Link>
        </div>
      )}

      <section className="card flex flex-col gap-4" aria-labelledby="names-title">
        <div>
          <h2 id="names-title" className="text-lg font-semibold text-pine">
            Quem é você?
          </h2>
          <p className="mt-1 text-sm text-foreground/70">
            Toque no seu nome para descobrir quem você tirou.
          </p>
        </div>

        {participants.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {participants.map((participant) => (
              <li key={participant.id}>
                <Link
                  href={`${basePath}/entrar/${participant.id}`}
                  className="flex min-h-14 w-full items-center justify-center rounded-xl border border-wine/20 bg-white px-4 py-3 text-center text-lg font-semibold text-wine shadow-sm transition-colors hover:border-wine hover:bg-wine/5"
                >
                  {participant.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-foreground/20 px-4 py-6 text-center text-foreground/70">
            Todos os nomes já foram escolhidos.
          </p>
        )}
      </section>

      <Link href={`${basePath}/voltar`} className="btn-secondary">
        Já escolhi meu nome
      </Link>

      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm text-foreground/70">
          Falta alguém da família abrir o link?
        </p>
        <WhatsAppShareLink
          message={shareMessage}
          label="Enviar o link no WhatsApp"
          className="btn-whatsapp w-full"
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
