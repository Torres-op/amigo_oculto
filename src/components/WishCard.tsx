import type { ReactNode } from "react";
import type { WishView } from "@/lib/wishes";

interface WishCardProps {
  wish: Pick<WishView, "type" | "url" | "title" | "image" | "price" | "note">;
  actions?: ReactNode;
}

function LinkIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.6 1.6" />
      <path d="M14 10.5a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.6-1.6" />
    </svg>
  );
}

export function WishCard({ wish, actions }: WishCardProps) {
  return (
    <article className="flex gap-4">
      {wish.image ? (
        <img
          src={wish.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-20 shrink-0 rounded-xl border-2 border-biscuit bg-snow object-contain p-1"
        />
      ) : wish.type === "link" ? (
        <div
          aria-hidden="true"
          className="flex w-8 shrink-0 justify-center pt-0.5 text-holly"
        >
          <LinkIcon />
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-[1.0625rem] leading-snug font-semibold break-words text-ink">
          {wish.title}
        </h3>
        {wish.price && (
          <p className="text-[0.9375rem] font-semibold text-holly tabular-nums">
            {wish.price}
          </p>
        )}
        {wish.note && (
          <p className="text-[0.9375rem] leading-normal break-words text-pretty text-holly-deep">
            {wish.note}
          </p>
        )}
        {wish.url && (
          <a
            href={wish.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="tin-link-block self-start text-[0.9375rem]"
          >
            Ver produto
            <span className="sr-only"> (abre em uma nova aba)</span>
          </a>
        )}
        {actions}
      </div>
    </article>
  );
}
