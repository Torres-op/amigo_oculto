"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import seal from "../../public/selo-los-torres-lustosa.png";

interface FamilySealProps {
  size?: "hero" | "page";
  heading?: boolean;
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

const CORNER_OFFSET = 12;

function cornerWidth(): number {
  return window.innerWidth >= 640 ? 120 : 92;
}

export function FamilySeal({
  size = "page",
  heading = false,
  overlay,
}: FamilySealProps) {
  const placeholderRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const placeholder = placeholderRef.current;
    const layer = layerRef.current;

    if (!placeholder || !layer) {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let docTop = 0;
    let docLeft = 0;
    let width = 0;
    let height = 0;

    const measure = () => {
      const rect = placeholder.getBoundingClientRect();
      docTop = rect.top + window.scrollY;
      docLeft = rect.left + window.scrollX;
      width = rect.width;
      height = rect.height;
    };

    const applyFlow = () => {
      layer.style.position = "absolute";
      layer.style.inset = "0";
      layer.style.width = "";
      layer.style.transform = "";
      if (overlayRef.current) {
        overlayRef.current.style.opacity = "";
      }
    };

    const update = () => {
      frame = 0;
      const scroll = window.scrollY;

      if (scroll <= 0 || width === 0) {
        applyFlow();
        return;
      }

      const distance = Math.max(height * 1.4, 1);
      const progress = Math.min(scroll / distance, 1);
      const eased = reducedMotion.matches
        ? progress < 1
          ? 0
          : 1
        : 1 - Math.pow(1 - progress, 3);
      const endScale = cornerWidth() / width;
      const x = docLeft + (CORNER_OFFSET - docLeft) * eased;
      const y = docTop - scroll + (CORNER_OFFSET - (docTop - scroll)) * eased;
      const scale = 1 + (endScale - 1) * eased;

      layer.style.position = "fixed";
      layer.style.inset = "0 auto auto 0";
      layer.style.width = `${width}px`;
      layer.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

      if (overlayRef.current) {
        overlayRef.current.style.opacity = String(
          Math.max(0, 1 - eased * 2.5),
        );
      }
    };

    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };

    const remeasure = () => {
      measure();
      update();
    };

    measure();
    update();

    const resizeObserver = new ResizeObserver(remeasure);
    resizeObserver.observe(placeholder);
    window.addEventListener("resize", remeasure);
    window.addEventListener("scroll", schedule, { passive: true });
    reducedMotion.addEventListener("change", schedule);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("scroll", schedule);
      reducedMotion.removeEventListener("change", schedule);
    };
  }, []);

  const image = (
    <Image
      src={seal}
      alt="Amigo Secreto Los Torres Lustosa"
      preload
      sizes={SIZES[size].sizes}
      className="h-auto w-full drop-shadow-seal"
    />
  );

  return (
    <div
      ref={placeholderRef}
      className={`relative z-40 mx-auto aspect-[2752/1536] ${SIZES[size].box}`}
    >
      <div
        ref={layerRef}
        className="pointer-events-none absolute inset-0 origin-top-left"
      >
        {heading ? <h1>{image}</h1> : image}
        {overlay && (
          <div ref={overlayRef} className="absolute inset-x-[4%] top-[73%]">
            {overlay}
          </div>
        )}
      </div>
    </div>
  );
}
