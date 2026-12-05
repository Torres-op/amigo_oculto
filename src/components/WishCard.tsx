import type { ReactNode } from "react";
import type { WishView } from "@/lib/wishes";

interface WishCardProps {
  wish: Pick<WishView, "type" | "url" | "title" | "image" | "price" | "note">;
  actions?: ReactNode;
}

export function WishCard({ wish, actions }: WishCardProps) {
  return (
    <article className="flex gap-4 rounded-xl border border-foreground/10 bg-white p-4">
      {wish.image ? (
        <img
          src={wish.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-20 w-20 shrink-0 rounded-lg bg-background object-contain"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-gold-soft/60 text-3xl"
        >
          {wish.type === "link" ? "🔗" : "🎁"}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="font-semibold break-words">{wish.title}</h3>
        {wish.price && (
          <p className="text-sm font-semibold text-pine">{wish.price}</p>
        )}
        {wish.note && (
          <p className="text-sm break-words text-foreground/70">{wish.note}</p>
        )}
        {wish.url && (
          <a
            href={wish.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="self-start text-sm font-semibold text-wine underline underline-offset-4"
          >
            Ver produto
          </a>
        )}
        {actions}
      </div>
    </article>
  );
}
