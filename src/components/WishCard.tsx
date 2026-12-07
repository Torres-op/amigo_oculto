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
      className="size-8"
    >
      <path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.6 1.6" />
      <path d="M14 10.5a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.6-1.6" />
    </svg>
  );
}

function GiftIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-8"
    >
      <rect x="3.5" y="8.5" width="17" height="4" rx="1" />
      <path d="M5 12.5v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" />
      <path d="M12 8.5v12" />
      <path d="M12 8.5c-1.2-2.9-3.4-4.6-5-3.6-1.4.9-.6 3.6 5 3.6Z" />
      <path d="M12 8.5c1.2-2.9 3.4-4.6 5-3.6 1.4.9.6 3.6-5 3.6Z" />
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
      ) : (
        <div
          aria-hidden="true"
          className="flex size-20 shrink-0 items-center justify-center rounded-xl border-2 border-biscuit bg-snow text-holly"
        >
          {wish.type === "link" ? <LinkIcon /> : <GiftIcon />}
        </div>
      )}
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
            className="tin-link mt-1 self-start text-[0.9375rem]"
          >
            Ver produto
          </a>
        )}
        {actions}
      </div>
    </article>
  );
}
