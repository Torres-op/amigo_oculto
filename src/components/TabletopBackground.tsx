type Ornament = {
  kind: "sparkle" | "star" | "flake" | "dot";
  left: string;
  top: string;
  size: number;
  rotate?: number;
  wideOnly?: boolean;
};

const ORNAMENTS: Ornament[] = [
  { kind: "sparkle", left: "6%", top: "7%", size: 18, rotate: 8 },
  { kind: "star", left: "17%", top: "1.2%", size: 12, rotate: -12 },
  { kind: "sparkle", left: "-1%", top: "16%", size: 30, rotate: 10 },
  { kind: "flake", left: "15%", top: "19%", size: 20, rotate: 14 },
  { kind: "star", left: "10.5%", top: "26%", size: 30, rotate: -12, wideOnly: true },
  { kind: "dot", left: "1.5%", top: "31%", size: 5 },
  { kind: "dot", left: "1.2%", top: "40%", size: 4 },
  { kind: "sparkle", left: "9%", top: "46%", size: 12, rotate: -6 },
  { kind: "flake", left: "0.4%", top: "54%", size: 13, rotate: 20 },
  { kind: "sparkle", left: "2%", top: "57%", size: 28, rotate: 4, wideOnly: true },
  { kind: "dot", left: "12%", top: "60%", size: 3, wideOnly: true },
  { kind: "flake", left: "4%", top: "63%", size: 16, rotate: 30 },
  { kind: "star", left: "1%", top: "74%", size: 10, rotate: 18 },
  { kind: "star", left: "13%", top: "78%", size: 20, rotate: 12 },
  { kind: "flake", left: "-1.2%", top: "86%", size: 28, rotate: 12 },
  { kind: "dot", left: "7%", top: "91%", size: 4 },
  { kind: "sparkle", left: "24%", top: "4%", size: 10, wideOnly: true },
  { kind: "dot", left: "26.5%", top: "13%", size: 6, wideOnly: true },
  { kind: "flake", left: "21%", top: "22%", size: 14, wideOnly: true },
  { kind: "star", left: "33%", top: "1.5%", size: 11, rotate: 6, wideOnly: true },
  { kind: "sparkle", left: "71%", top: "3%", size: 14, rotate: -10, wideOnly: true },
  { kind: "dot", left: "78%", top: "15%", size: 5, wideOnly: true },
  { kind: "flake", left: "80%", top: "26%", size: 18, rotate: 4, wideOnly: true },
  { kind: "sparkle", left: "93%", top: "0.5%", size: 34, rotate: -8 },
  { kind: "flake", left: "88%", top: "8%", size: 22, rotate: 22 },
  { kind: "dot", left: "95%", top: "17%", size: 5 },
  { kind: "star", left: "91%", top: "29%", size: 16, rotate: -14 },
  { kind: "dot", left: "97.6%", top: "36%", size: 5 },
  { kind: "dot", left: "86%", top: "44%", size: 4 },
  { kind: "flake", left: "96.5%", top: "50%", size: 14, rotate: 40 },
  { kind: "dot", left: "98%", top: "63%", size: 6 },
  { kind: "sparkle", left: "86%", top: "67%", size: 11, rotate: 6 },
  { kind: "flake", left: "89%", top: "74%", size: 32, rotate: 8, wideOnly: true },
  { kind: "sparkle", left: "93%", top: "84%", size: 19, rotate: -4 },
  { kind: "star", left: "98.4%", top: "90%", size: 9, rotate: -20 },
  { kind: "flake", left: "87.5%", top: "95%", size: 12, rotate: 18 },
];

function SparkleShape() {
  return (
    <path d="M12 0c.9 6.4 4.7 10.2 12 12-7.3 1.8-11.1 5.6-12 12-.9-6.4-4.7-10.2-12-12C7.3 10.2 11.1 6.4 12 0Z" />
  );
}

function StarShape() {
  return (
    <path
      strokeLinejoin="round"
      strokeWidth="1.2"
      d="M12 .9l2.9 8 8.5.3-6.7 5.2 2.4 8.2-7.1-4.8-7.1 4.8 2.4-8.2L.6 9.2l8.5-.3Z"
    />
  );
}

function FlakeShape() {
  return (
    <g fill="none" strokeWidth="1.6" strokeLinecap="round">
      {[0, 60, 120].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 12 12)`}>
          <path d="M12 1v22" />
          <path d="M9 4l3 3 3-3M9 20l3-3 3 3" />
        </g>
      ))}
    </g>
  );
}

const KIND_CLASS: Record<Ornament["kind"], string> = {
  sparkle: "fill-tinsel",
  star: "fill-tinsel stroke-tinsel",
  flake: "stroke-snow opacity-80",
  dot: "fill-snow opacity-70",
};

export function TabletopBackground() {
  return (
    <div
      aria-hidden="true"
      data-tablecloth=""
      className="bg-tablecloth pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {ORNAMENTS.map((ornament, index) => (
        <svg
          key={index}
          viewBox="0 0 24 24"
          width={ornament.size}
          height={ornament.size}
          style={{
            left: ornament.left,
            top: ornament.top,
            rotate: `${ornament.rotate ?? 0}deg`,
          }}
          className={`absolute ${KIND_CLASS[ornament.kind]} ${ornament.wideOnly ? "hidden md:block" : ""}`}
        >
          {ornament.kind === "sparkle" && <SparkleShape />}
          {ornament.kind === "star" && <StarShape />}
          {ornament.kind === "flake" && <FlakeShape />}
          {ornament.kind === "dot" && <circle cx="12" cy="12" r="12" />}
        </svg>
      ))}
      <div className="bg-grain absolute inset-0 opacity-80 mix-blend-overlay brightness-65 contrast-300 grayscale" />
      <div className="bg-grain-coarse absolute inset-0 opacity-7 mix-blend-screen grayscale contrast-200" />
      <div className="bg-grain-coarse absolute inset-0 -scale-x-100 opacity-18 mix-blend-multiply grayscale contrast-[1.6]" />
    </div>
  );
}
