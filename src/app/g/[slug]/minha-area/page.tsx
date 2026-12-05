import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GroupHeader } from "@/components/GroupHeader";
import { MyWishList } from "@/components/MyWishList";
import { LoadingCard, PageShell } from "@/components/PageShell";
import { RevealCard } from "@/components/RevealCard";
import { WishCard } from "@/components/WishCard";
import { getCurrentParticipant } from "@/lib/participants";
import { publicGroupPath } from "@/lib/url";
import { getReceiverView, toWishView } from "@/lib/wishes";
import { MAX_WISHES } from "@/models/Participant";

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
  const receiver = participant.receiverId
    ? await getReceiverView(group.id, participant.receiverId)
    : null;

  return (
    <>
      <GroupHeader group={group} />

      <p className="text-center text-lg">
        Olá, <strong>{participant.name}</strong>!
      </p>

      {receiver ? (
        <>
          <RevealCard receiverName={receiver.name} />

          <section className="flex flex-col gap-4" aria-labelledby="receiver-wishes-title">
            <h2 id="receiver-wishes-title" className="text-xl font-bold text-wine">
              Lista de desejos de {receiver.name}
            </h2>
            {receiver.wishes.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {receiver.wishes.map((wish) => (
                  <li key={wish.id}>
                    <WishCard wish={wish} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-foreground/20 px-4 py-6 text-center text-foreground/70">
                {receiver.name} ainda não adicionou desejos. Avisaremos por
                e-mail quando adicionar.
              </p>
            )}
          </section>
        </>
      ) : (
        <p className="card text-center text-foreground/70">
          O sorteio está sendo atualizado. Tente de novo em alguns minutos.
        </p>
      )}

      <hr className="border-gold/30" />

      <MyWishList
        slug={group.slug}
        wishes={participant.wishes.map(toWishView)}
        maxWishes={MAX_WISHES}
      />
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
