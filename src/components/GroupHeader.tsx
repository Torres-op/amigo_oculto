import type { PublicGroup } from "@/lib/participants";

interface GroupHeaderProps {
  group: PublicGroup;
}

const CHIP_CLASS =
  "inline-flex items-center gap-1.5 rounded-full border-2 border-holly bg-parchment px-3 py-0.5 text-[0.9375rem] text-holly-deep";

function StarGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      className="size-3 shrink-0 text-holly"
    >
      <path
        d="M6 0.5 7.3 4.7 11.5 6 7.3 7.3 6 11.5 4.7 7.3 0.5 6 4.7 4.7Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function GroupHeader({ group }: GroupHeaderProps) {
  if (!group.budget) {
    return null;
  }

  return (
    <dl className="flex justify-center">
      <div className={CHIP_CLASS}>
        <StarGlyph />
        <dt>Valor sugerido:</dt>
        <dd className="font-semibold tabular-nums">{group.budget}</dd>
      </div>
    </dl>
  );
}
