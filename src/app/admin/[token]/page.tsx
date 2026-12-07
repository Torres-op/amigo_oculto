import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CopyButton } from "@/components/CopyButton";
import { LoadingCard, PageShell } from "@/components/PageShell";
import {
  WhatsAppShareLink,
  groupInviteMessage,
} from "@/components/WhatsAppShareLink";
import { AddParticipantForm } from "@/components/admin/AddParticipantForm";
import { AdminGroupForm } from "@/components/admin/AdminGroupForm";
import { AdminParticipantList } from "@/components/admin/AdminParticipantList";
import { RedrawPanel } from "@/components/admin/RedrawPanel";
import { findGroupByAdminToken, listAdminParticipants } from "@/lib/admin";
import { MIN_PARTICIPANTS } from "@/lib/draw";
import { getAppUrl, publicGroupPath } from "@/lib/url";

export const metadata: Metadata = {
  title: "Painel do admin",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type AdminPageProps = PageProps<"/admin/[token]">;

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5 size-5 shrink-0 text-berry"
    >
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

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
  const shareMessage = groupInviteMessage(group.name, publicUrl);

  return (
    <>
      <header className="flex flex-col gap-5">
        <h1 className="text-3xl font-semibold text-balance break-words text-holly sm:text-4xl">
          Painel do organizador
        </h1>
        <div className="flex items-start gap-3 rounded-2xl bg-biscuit px-4 py-3.5">
          <LockIcon />
          <p className="text-[0.9375rem] leading-normal text-pretty text-ink">
            <strong className="font-semibold text-berry">
              Este link é só seu.
            </strong>{" "}
            Não compartilhe com os participantes. Aqui você
            gerencia o grupo, mas os pares sorteados continuam em segredo.
          </p>
        </div>
      </header>

      <section
        className="flex flex-col gap-4 border-t-2 border-biscuit pt-8"
        aria-labelledby="public-link-title"
      >
        <h2
          id="public-link-title"
          className="text-2xl font-semibold text-balance text-holly"
        >
          Link para a família
        </h2>
        <p className="tin-url">{publicUrl}</p>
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
        key={group.budget ?? ""}
        token={token}
        budget={group.budget}
      />

      <RedrawPanel token={token} />
    </>
  );
}

export default function AdminPage({ params }: AdminPageProps) {
  return (
    <PageShell size="lg">
      <Suspense fallback={<LoadingCard />}>
        <AdminContent params={params} />
      </Suspense>
    </PageShell>
  );
}
