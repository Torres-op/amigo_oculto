import { AddWishForm } from "@/components/AddWishForm";
import { EditableWish } from "@/components/EditableWish";
import type { WishView } from "@/lib/wishes";

interface MyWishListProps {
  slug: string;
  wishes: WishView[];
  maxWishes: number;
}

const HEADING_ID = "my-wishes-title";

export function MyWishList({ slug, wishes, maxWishes }: MyWishListProps) {
  return (
    <section className="flex flex-col gap-5" aria-labelledby={HEADING_ID}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2
          id={HEADING_ID}
          tabIndex={-1}
          className="text-2xl font-semibold text-balance text-holly outline-none"
        >
          Minha lista de desejos
        </h2>
        <span className="rounded-full border-2 border-holly px-3 py-0.5 text-[0.9375rem] font-semibold text-holly-deep tabular-nums">
          {wishes.length} de {maxWishes}
        </span>
      </div>

      {wishes.length > 0 && (
        <ul className="tin-list">
          {wishes.map((wish) => (
            <li key={wish.id} className="p-4">
              <EditableWish slug={slug} wish={wish} listHeadingId={HEADING_ID} />
            </li>
          ))}
        </ul>
      )}

      {wishes.length < maxWishes ? (
        <AddWishForm
          slug={slug}
          wishCount={wishes.length}
          initialType={wishes.at(-1)?.type ?? "text"}
        />
      ) : (
        <p className="text-center text-[0.9375rem] leading-normal text-pretty text-holly-deep">
          Você chegou ao limite de {maxWishes} desejos. Remova um para
          adicionar outro.
        </p>
      )}
    </section>
  );
}
