import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CopyButton } from "@/components/CopyButton";
import { LoadingCard, PageShell } from "@/components/PageShell";
import { WhatsAppShareLink } from "@/components/WhatsAppShareLink";
import { AddParticipantForm } from "@/components/admin/AddParticipantForm";
import { AdminGroupForm } from "@/components/admin/AdminGroupForm";
import { AdminParticipantList } from "@/components/admin/AdminParticipantList";
import { RedrawPanel } from "@/components/admin/RedrawPanel";
import { findGroupByAdminToken, listAdminParticipants } from "@/lib/admin";
import { MIN_PARTICIPANTS } from "@/lib/draw";
import { toDateInputValue } from "@/lib/format";
import { getAppUrl, publicGroupPath } from "@/lib/url";

export const metadata: Metadata = {
  title: "Painel do admin",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type AdminPageProps = PageProps<"/admin/[token]">;

async function AdminContent({ params }: Pick<AdminPageProps, "params">) {
  const { token } = await params;
  await connection();

  const group = await findGroupByAdminToken(token);

  if (!group) {
    notFound();
  }

  const [participants, appUrl] = await Promise.all([
    listAdminParticipants(group.id),
    getAppUrl(),
  ]);
  const publicUrl = `${appUrl}${publicGroupPath(group.slug)}`;
  const shareMessage = `Vamos fazer o amigo secreto "${group.name}"! Escolha o seu nome e descubra quem você tirou: ${publicUrl}`;

  return (
    <>
      <header className="text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-gold">
          Painel do admin
        </p>
        <h1 className="mt-2 text-3xl font-bold text-wine">{group.name}</h1>
        <p className="mt-3 text-sm text-foreground/70">
          Este link é só seu. Não compartilhe com os participantes. Aqui você
          gerencia o grupo, mas os pares sorteados continuam em segredo.
        </p>
      </header>

      <section className="card flex flex-col gap-4" aria-labelledby="public-link-title">
        <h2 id="public-link-title" className="text-lg font-semibold text-pine">
          Link para a família
        </h2>
        <p className="break-all rounded-xl bg-background px-4 py-3 font-mono text-sm">
          {publicUrl}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <CopyButton value={publicUrl} label="Copiar link" />
          <WhatsAppShareLink message={shareMessage} />
        </div>
      </section>

      <AdminParticipantList
        token={token}
        participants={participants}
        minParticipants={MIN_PARTICIPANTS}
      />

      <AddParticipantForm
        token={token}
        participants={participants.map(({ id, name }) => ({ id, name }))}
      />

      <AdminGroupForm
        key={`${group.name}|${toDateInputValue(group.eventDate)}|${group.budget ?? ""}`}
        token={token}
        name={group.name}
        eventDate={toDateInputValue(group.eventDate)}
        budget={group.budget ?? ""}
      />

      <RedrawPanel token={token} />
    </>
  );
}

export default function AdminPage({ params }: AdminPageProps) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingCard />}>
        <AdminContent params={params} />
      </Suspense>
    </PageShell>
  );
}
