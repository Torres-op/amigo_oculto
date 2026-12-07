import Image from "next/image";
import type { ReactNode } from "react";
import seal from "../../public/selo-los-torres-lustosa.png";

interface FamilySealProps {
  size?: "hero" | "page";
  heading?: boolean;
  decorative?: boolean;
  overlay?: ReactNode;
}

const SIZES = {
  hero: {
    box: "w-[92%] max-w-[38rem]",
    sizes: "(min-width: 690px) 38rem, 92vw",
  },
  page: {
    box: "w-[64%] max-w-[20rem]",
    sizes: "(min-width: 500px) 20rem, 64vw",
  },
};

export function FamilySeal({
  size = "page",
  heading = false,
  decorative = false,
  overlay,
}: FamilySealProps) {
  const image = (
    <Image
      src={seal}
      alt={decorative ? "" : "Amigo Secreto Los Torres Lustosa"}
      preload
      sizes={SIZES[size].sizes}
      className="h-auto w-full drop-shadow-seal"
    />
  );

  return (
    <header className={`relative z-20 mx-auto ${SIZES[size].box}`}>
      {heading ? <h1>{image}</h1> : image}
      {overlay && (
        <div
          aria-hidden={decorative ? true : undefined}
          className="absolute inset-x-[4%] top-[73%]"
        >
          {overlay}
        </div>
      )}
    </header>
  );
}
