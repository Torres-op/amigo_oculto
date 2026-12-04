import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GroupHeader } from "@/components/GroupHeader";
import { LoadingCard, PageShell } from "@/components/PageShell";
import {
  findParticipantName,
  getCurrentParticipant,
} from "@/lib/participants";
import { publicGroupPath } from "@/lib/url";

export const metadata: Metadata = {
  title: "Minha área",
};

type MyAreaPageProps = PageProps<"/g/[slug]/minha-area">;

async function MyAreaContent({ params }: Pick<MyAreaPageProps, "params">) {
  const { slug } = await params;
  await connection();

  const current = await getCurrentParticipant(slug);

  if (!current) {
    redirect(publicGroupPath(slug));
  }

  const { group, participant } = current;
  const receiverName = participant.receiverId
    ? await findParticipantName(group.id, participant.receiverId)
    : null;

  return (
    <>
      <GroupHeader group={group} />

      <section className="card flex flex-col gap-2 text-center" aria-labelledby="draw-title">
        <p className="text-base text-foreground/80">
          Olá, <strong>{participant.name}</strong>!
        </p>
        <h2 id="draw-title" className="text-sm font-semibold uppercase tracking-widest text-gold">
          Você tirou
        </h2>
        <p className="text-4xl font-bold text-wine">
          {receiverName ?? "Sorteio indisponível"}
        </p>
      </section>
    </>
  );
}

export default function MyAreaPage({ params }: MyAreaPageProps) {
  return (
    <PageShell>
      <Suspense fallback={<LoadingCard />}>
        <MyAreaContent params={params} />
      </Suspense>
    </PageShell>
  );
}
