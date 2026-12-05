"use client";

import { useEffect, useRef } from "react";

type Flake = {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  sway: number;
  phase: number;
  alpha: number;
};

type SnowfallProps = {
  density?: number;
  maxFlakes?: number;
  color?: string;
  zIndex?: number;
  duration?: number;
};

const EASE_OFF_SECONDS = 8;
const FADE_SECONDS = 12;
const NARROW_WIDTH = 640;
const EDGE_BAND = 30;

export default function Snowfall({
  density = 4,
  maxFlakes = 70,
  color = "251, 243, 228",
  zIndex = 0,
  duration = 25,
}: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let flakes: Flake[] = [];
    let width = 0;
    let height = 0;
    let rafId = 0;
    let last = 0;
    let elapsed = 0;
    let finished = false;

    const pickX = (narrow: boolean) => {
      if (!narrow || Math.random() < 0.4) return Math.random() * width;
      const offset = Math.random() * EDGE_BAND;
      return Math.random() < 0.5 ? offset : width - offset;
    };

    const makeFlake = (anywhere: boolean): Flake => {
      const narrow = width < NARROW_WIDTH;
      const big = Math.random() < (narrow ? 0.3 : 0.12);
      const r = big ? 2.5 + Math.random() : 0.8 + Math.random() * 1.6;
      return {
        x: pickX(narrow),
        y: anywhere ? Math.random() * height : -r * 2,
        r,
        speed: 14 + r * 9 + Math.random() * 8,
        drift: 6 + r * 2 + Math.random() * 10,
        sway: 0.3 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        alpha: big ? 0.5 + Math.random() * 0.3 : 0.25 + Math.random() * 0.45,
      };
    };

    const respawnChance = () => {
      const left = duration - elapsed;
      if (left <= 0) return 0;
      return Math.min(1, left / EASE_OFF_SECONDS);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = Math.min(
        maxFlakes,
        Math.round(((width * height) / 100_000) * density),
      );
      if (flakes.length > target) flakes = flakes.slice(0, target);
      if (elapsed < duration) {
        while (flakes.length < target) flakes.push(makeFlake(true));
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      const t = now / 1000;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = `rgb(${color})`;
      const fade = Math.max(
        0,
        1 - Math.max(0, elapsed - duration) / FADE_SECONDS,
      );
      let kept = 0;
      for (const f of flakes) {
        f.y += f.speed * dt;
        if (f.y - f.r > height) {
          if (Math.random() >= respawnChance()) continue;
          Object.assign(f, makeFlake(false));
        }
        flakes[kept++] = f;

        const x = f.x + Math.sin(t * f.sway + f.phase) * f.drift;
        ctx.globalAlpha = f.alpha * fade;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      flakes.length = kept;

      if (fade === 0 || (flakes.length === 0 && elapsed >= duration)) {
        ctx.clearRect(0, 0, width, height);
        flakes = [];
        finished = true;
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId || finished) return;
      last = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stop = () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const sync = () => {
      if (reducedMotion.matches) {
        stop();
        ctx.clearRect(0, 0, width, height);
      } else if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    resize();
    sync();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, [density, maxFlakes, color, duration]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex,
      }}
    />
  );
}
