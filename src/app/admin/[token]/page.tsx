import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CopyButton } from "@/components/CopyButton";
import { GroupCreatedSuccess } from "@/components/GroupCreatedSuccess";
import { LoadingCard, PageShell } from "@/components/PageShell";
import {
  WhatsAppShareLink,
  groupInviteMessage,
} from "@/components/WhatsAppShareLink";
import { AddExclusionForm } from "@/components/admin/AddExclusionForm";
import { AddParticipantForm } from "@/components/admin/AddParticipantForm";
import { AdminGroupForm } from "@/components/admin/AdminGroupForm";
import { AdminParticipantList } from "@/components/admin/AdminParticipantList";
import { LinkField } from "@/components/admin/LinkField";
import { RedrawPanel } from "@/components/admin/RedrawPanel";
import {
  findGroupByAdminToken,
  listAdminParticipants,
  listExclusionPairNames,
  type AdminExclusionPair,
} from "@/lib/admin";
import { MIN_PARTICIPANTS } from "@/lib/draw";
import { adminPath, getAppUrl, publicGroupPath } from "@/lib/url";

export const metadata: Metadata = {
  title: "Painel do organizador",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type AdminPageProps = PageProps<"/admin/[token]">;

const ADMIN_TITLE_ID = "admin-title";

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

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0"
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

interface ExclusionPairsProps {
  token: string;
  pairs: AdminExclusionPair[];
  participants: { id: string; name: string }[];
}

function ExclusionPairs({ token, pairs, participants }: ExclusionPairsProps) {
  return (
    <section
      className="flex flex-col gap-5 border-t-2 border-biscuit pt-8"
      aria-labelledby="exclusions-title"
    >
      <div>
        <h2
          id="exclusions-title"
          className="text-2xl font-semibold text-balance text-holly"
        >
          Quem não pode se tirar
        </h2>
        <p className="mt-2 text-[0.9375rem] leading-normal text-pretty text-holly-deep">
          A regra vale nos dois sentidos e continua valendo se você refizer o
          sorteio. Depois de adicionado, um par não pode ser removido.
        </p>
      </div>

      {pairs.length > 0 ? (
        <ul className="tin-list">
          {pairs.map(({ key, names: [first, second] }) => (
            <li key={key} className="px-4 py-3 break-words text-ink">
              {first} <span className="text-holly-deep">e</span> {second}{" "}
              <span className="text-holly-deep">não se tiram</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="tin-empty">
          Nenhum par cadastrado. Qualquer pessoa pode tirar qualquer outra.
        </p>
      )}

      <AddExclusionForm token={token} participants={participants} />
    </section>
  );
}

async function AdminContent({ params, searchParams }: AdminPageProps) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  await connection();

  const group = await findGroupByAdminToken(token);

  if (!group) {
    notFound();
  }

  const [participants, appUrl] = await Promise.all([
    listAdminParticipants(group.id, new Date()),
    getAppUrl(),
  ]);
  const publicUrl = `${appUrl}${publicGroupPath(group.slug)}`;
  const shareMessage = groupInviteMessage(group.name, publicUrl);
  const exclusionPairs = listExclusionPairNames(group.exclusions, participants);
  const isNewGroup = query.novo === "1";
  const emailSent = query.email === "1";
  const participantOptions = participants.map(({ id, name }) => ({ id, name }));
  const AdminTitle = isNewGroup ? "h2" : "h1";

  return (
    <>
      {isNewGroup && (
        <GroupCreatedSuccess
          groupName={group.name}
          publicUrl={publicUrl}
          adminUrl={`${appUrl}${adminPath(token)}`}
          closeHref={adminPath(token)}
          focusAfterCloseId={ADMIN_TITLE_ID}
          emailSent={emailSent}
        />
      )}

      <header
        className={`flex flex-col gap-5 ${isNewGroup ? "border-t-2 border-biscuit pt-8" : ""}`}
      >
        <AdminTitle
          id={ADMIN_TITLE_ID}
          tabIndex={-1}
          className="text-3xl font-semibold text-balance break-words text-holly outline-none sm:text-4xl"
        >
          Painel do organizador
        </AdminTitle>
        {!isNewGroup && (
          <div className="flex items-start gap-3 rounded-2xl bg-biscuit px-4 py-3.5">
            <LockIcon />
            <p className="text-[0.9375rem] leading-normal text-pretty text-ink">
              <strong className="font-semibold text-berry">
                Este link é só seu.
              </strong>{" "}
              Não compartilhe com os participantes. Aqui você gerencia o grupo,
              mas os pares sorteados continuam em segredo.
            </p>
          </div>
        )}
      </header>

      {!isNewGroup && (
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
          <LinkField value={publicUrl} label="Link para a família" />
          <div className="flex flex-col gap-3 sm:flex-row">
            <CopyButton value={publicUrl} label="Copiar link" />
            <WhatsAppShareLink message={shareMessage} />
          </div>
          <a
            href={publicUrl}
            className="tin-link-block gap-1.5 self-start text-[0.9375rem]"
          >
            Abrir o link e escolher meu nome
            <ArrowIcon />
          </a>
        </section>
      )}

      <AdminParticipantList
        token={token}
        participants={participants}
        minParticipants={MIN_PARTICIPANTS}
      />

      <AddParticipantForm token={token} participants={participantOptions} />

      <ExclusionPairs
        token={token}
        pairs={exclusionPairs}
        participants={participantOptions}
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

export default function AdminPage({ params, searchParams }: AdminPageProps) {
  return (
    <PageShell size="lg">
      <Suspense fallback={<LoadingCard />}>
        <AdminContent params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
