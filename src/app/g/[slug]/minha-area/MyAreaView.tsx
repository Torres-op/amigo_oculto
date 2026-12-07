import { GroupHeader } from "@/components/GroupHeader";
import { MyWishList } from "@/components/MyWishList";
import { RevealCard } from "@/components/RevealCard";
import { WishCard } from "@/components/WishCard";
import type { PublicGroup } from "@/lib/participants";
import type { ReceiverView, WishView } from "@/lib/wishes";

interface MyAreaViewProps {
  group: PublicGroup;
  participantName: string;
  receiver: ReceiverView | null;
  wishes: WishView[];
  maxWishes: number;
}

export function MyAreaView({
  group,
  participantName,
  receiver,
  wishes,
  maxWishes,
}: MyAreaViewProps) {
  return (
    <>
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-center text-3xl font-semibold text-balance break-words text-holly sm:text-4xl">
          Olá, {participantName}!
        </h1>
        <GroupHeader group={group} />
      </div>

      {receiver ? (
        <RevealCard receiverName={receiver.name}>
          <section
            className="flex flex-col gap-5"
            aria-labelledby="receiver-wishes-title"
          >
            <h2
              id="receiver-wishes-title"
              className="text-2xl font-semibold text-balance text-berry"
            >
              Lista de desejos de {receiver.name}
            </h2>
            {receiver.wishes.length > 0 ? (
              <ul className="flex flex-col gap-4">
                {receiver.wishes.map((wish) => (
                  <li
                    key={wish.id}
                    className="rounded-2xl border-2 border-holly bg-biscuit p-4 shadow-step"
                  >
                    <WishCard wish={wish} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border-2 border-dashed border-tinsel-ink bg-biscuit px-4 py-6 text-center text-[0.9375rem] leading-normal text-pretty text-holly-deep">
                {receiver.name} ainda não adicionou desejos. Avisaremos por
                e-mail quando adicionar.
              </p>
            )}
          </section>
        </RevealCard>
      ) : (
        <p className="tin-panel text-center text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
          O sorteio está sendo atualizado. Tente de novo em alguns minutos.
        </p>
      )}

      <hr className="border-t-2 border-biscuit" />

      <MyWishList slug={group.slug} wishes={wishes} maxWishes={maxWishes} />
    </>
  );
}
