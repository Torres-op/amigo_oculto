import { AddWishForm } from "@/components/AddWishForm";
import { EditableWish } from "@/components/EditableWish";
import type { WishView } from "@/lib/wishes";

interface MyWishListProps {
  slug: string;
  wishes: WishView[];
  maxWishes: number;
}

export function MyWishList({ slug, wishes, maxWishes }: MyWishListProps) {
  return (
    <section className="flex flex-col gap-4" aria-labelledby="my-wishes-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="my-wishes-title" className="text-xl font-bold text-pine">
          Minha lista de desejos
        </h2>
        <span className="text-sm text-foreground/70">
          {wishes.length} de {maxWishes}
        </span>
      </div>

      {wishes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-foreground/20 px-4 py-6 text-center text-foreground/70">
          Você ainda não adicionou desejos. Quem tirou você vai ver esta lista.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {wishes.map((wish) => (
            <li key={wish.id}>
              <EditableWish slug={slug} wish={wish} />
            </li>
          ))}
        </ul>
      )}

      {wishes.length < maxWishes ? (
        <AddWishForm slug={slug} />
      ) : (
        <p className="text-center text-sm text-foreground/70">
          Você chegou ao limite de {maxWishes} desejos. Remova um para
          adicionar outro.
        </p>
      )}
    </section>
  );
}
