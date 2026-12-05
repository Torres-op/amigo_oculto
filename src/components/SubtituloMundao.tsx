import { Grandstander } from "next/font/google";

const grandstander = Grandstander({
  variable: "--font-grandstander",
  subsets: ["latin"],
  weight: "900",
  style: "italic",
});

const TEXT = "ACABA NÃO MUNDÃO!!!";

interface SubtituloMundaoProps {
  className?: string;
}

export function SubtituloMundao({ className = "" }: SubtituloMundaoProps) {
  return (
    <svg
      role="img"
      aria-label="Acaba não, mundão!!!"
      viewBox="0 0 1000 156"
      className={`${grandstander.variable} block h-auto w-full overflow-visible font-shout font-black italic ${className}`}
    >
      <title>Acaba não, mundão!!!</title>
      <text
        x="500"
        y="116"
        textAnchor="middle"
        textLength="930"
        lengthAdjust="spacingAndGlyphs"
        fontSize="100"
        transform="translate(9 11)"
        strokeWidth="22"
        strokeLinejoin="round"
        className="fill-berry-shadow stroke-berry-shadow"
      >
        {TEXT}
      </text>
      <text
        x="500"
        y="116"
        textAnchor="middle"
        textLength="930"
        lengthAdjust="spacingAndGlyphs"
        fontSize="100"
        strokeWidth="16"
        strokeLinejoin="round"
        paintOrder="stroke fill"
        className="fill-snow stroke-berry-deep"
      >
        {TEXT}
      </text>
    </svg>
  );
}
