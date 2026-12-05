type Ornament = {
  kind: "star" | "flake" | "dot";
  left: string;
  top: string;
  size: number;
  rotate?: number;
  wideOnly?: boolean;
};

const ORNAMENTS: Ornament[] = [
  { kind: "star", left: "6%", top: "7%", size: 18, rotate: 8 },
  { kind: "flake", left: "15%", top: "19%", size: 20, rotate: 14 },
  { kind: "dot", left: "3%", top: "31%", size: 5 },
  { kind: "star", left: "9%", top: "46%", size: 12, rotate: -6 },
  { kind: "flake", left: "4%", top: "63%", size: 16, rotate: 30 },
  { kind: "star", left: "13%", top: "78%", size: 20, rotate: 12 },
  { kind: "dot", left: "7%", top: "91%", size: 4 },
  { kind: "star", left: "24%", top: "4%", size: 10, wideOnly: true },
  { kind: "flake", left: "22%", top: "57%", size: 14, wideOnly: true },
  { kind: "dot", left: "27%", top: "86%", size: 6, wideOnly: true },
  { kind: "star", left: "71%", top: "3%", size: 14, rotate: -10, wideOnly: true },
  { kind: "dot", left: "77%", top: "38%", size: 5, wideOnly: true },
  { kind: "flake", left: "76%", top: "72%", size: 18, rotate: 4, wideOnly: true },
  { kind: "flake", left: "88%", top: "8%", size: 22, rotate: 22 },
  { kind: "dot", left: "95%", top: "17%", size: 5 },
  { kind: "star", left: "91%", top: "29%", size: 16, rotate: -14 },
  { kind: "dot", left: "84%", top: "44%", size: 4 },
  { kind: "flake", left: "94%", top: "52%", size: 14, rotate: 40 },
  { kind: "star", left: "86%", top: "67%", size: 11, rotate: 6 },
  { kind: "star", left: "93%", top: "84%", size: 19, rotate: -4 },
  { kind: "flake", left: "82%", top: "94%", size: 12, rotate: 18 },
];

function StarShape() {
  return (
    <path d="M12 0c.9 6.4 4.7 10.2 12 12-7.3 1.8-11.1 5.6-12 12-.9-6.4-4.7-10.2-12-12C7.3 10.2 11.1 6.4 12 0Z" />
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

export function TabletopBackground() {
  return (
    <div
      aria-hidden="true"
      className="bg-tablecloth pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="bg-grain absolute inset-0 opacity-45 mix-blend-overlay" />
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
          className={`absolute ${ornament.kind === "flake" ? "stroke-snow opacity-80" : ornament.kind === "dot" ? "fill-snow opacity-70" : "fill-tinsel"} ${ornament.wideOnly ? "hidden md:block" : ""}`}
        >
          {ornament.kind === "star" && <StarShape />}
          {ornament.kind === "flake" && <FlakeShape />}
          {ornament.kind === "dot" && <circle cx="12" cy="12" r="12" />}
        </svg>
      ))}
    </div>
  );
}
