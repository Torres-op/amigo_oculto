import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoadingCard, PageShell } from "@/components/PageShell";
import { getCurrentParticipant } from "@/lib/participants";
import { getAppUrl, publicGroupPath } from "@/lib/url";
import { getReceiverView, toWishView } from "@/lib/wishes";
import { MAX_WISHES } from "@/models/Participant";
import { MyAreaView } from "./MyAreaView";

export const metadata: Metadata = {
  title: "Minha área",
};

type MyAreaPageProps = PageProps<"/g/[slug]/minha-area">;

async function MyAreaContent({ params }: Pick<MyAreaPageProps, "params">) {
  const { slug } = await params;
  await connection();

  const current = await getCurrentParticipant(slug);

  if (!current) {
    redirect(`${publicGroupPath(slug)}/voltar?de=minha-area`);
  }

  const { group, participant } = current;
  const [receiver, appUrl] = await Promise.all([
    participant.receiverId
      ? getReceiverView(group.id, participant.receiverId)
      : null,
    getAppUrl(),
  ]);

  return (
    <MyAreaView
      group={group}
      participantName={participant.name}
      receiver={receiver}
      wishes={participant.wishes.map(toWishView)}
      maxWishes={MAX_WISHES}
      publicUrl={`${appUrl}${publicGroupPath(group.slug)}`}
    />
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
