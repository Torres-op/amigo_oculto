import { GroupHeader } from "@/components/GroupHeader";
import { MyWishList } from "@/components/MyWishList";
import { RevealCard } from "@/components/RevealCard";
import { SubmitButton } from "@/components/SubmitButton";
import {
  WhatsAppShareLink,
  groupInviteMessage,
} from "@/components/WhatsAppShareLink";
import { WishCard } from "@/components/WishCard";
import type { PublicGroup } from "@/lib/participants";
import { publicGroupPath } from "@/lib/url";
import type { ReceiverView, WishView } from "@/lib/wishes";
import { signOutAction } from "../actions";

interface MyAreaViewProps {
  group: PublicGroup;
  participantName: string;
  receiver: ReceiverView | null;
  wishes: WishView[];
  maxWishes: number;
  publicUrl: string;
}

export function MyAreaView({
  group,
  participantName,
  receiver,
  wishes,
  maxWishes,
  publicUrl,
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
              className="text-2xl font-semibold text-balance text-holly"
            >
              Lista de desejos de {receiver.name}
            </h2>
            {receiver.wishes.length > 0 ? (
              <ul className="tin-list">
                {receiver.wishes.map((wish) => (
                  <li key={wish.id} className="p-4">
                    <WishCard wish={wish} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tin-empty">
                {receiver.name} ainda não adicionou desejos. Avisaremos por
                e-mail quando adicionar.
              </p>
            )}
          </section>
        </RevealCard>
      ) : (
        <div className="tin-panel flex flex-col items-center gap-4 text-center">
          <p className="text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
            O sorteio está sendo atualizado. Tente de novo em alguns minutos.
          </p>
          <a
            href={`${publicGroupPath(group.slug)}/minha-area`}
            className="tin-btn-secondary"
          >
            Atualizar
          </a>
        </div>
      )}

      <hr className="border-t-2 border-biscuit" />

      <MyWishList slug={group.slug} wishes={wishes} maxWishes={maxWishes} />

      <div className="flex flex-col items-center gap-3 border-t-2 border-biscuit pt-8 text-center">
        <p className="text-[0.9375rem] text-pretty text-holly-deep">
          Falta alguém da família abrir o link?
        </p>
        <WhatsAppShareLink
          message={groupInviteMessage(group.name, publicUrl)}
          className="tin-btn-secondary w-full sm:w-auto"
        />
      </div>

      <div className="flex flex-col items-center gap-1 border-t-2 border-biscuit pt-6 text-center">
        <form action={signOutAction.bind(null, group.slug)}>
          <SubmitButton
            pendingLabel="Saindo..."
            className="tin-btn-quiet text-center text-holly-deep"
          >
            Não é {participantName}? Sair
          </SubmitButton>
        </form>
        <p className="max-w-[30rem] text-[0.9375rem] leading-normal text-balance text-holly-deep">
          Escolheu o nome errado? Peça para quem organizou liberar o seu nome.
        </p>
      </div>
    </>
  );
}
