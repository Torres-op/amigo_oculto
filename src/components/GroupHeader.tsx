import { formatEventDate } from "@/lib/format";
import type { PublicGroup } from "@/lib/participants";

interface GroupHeaderProps {
  group: PublicGroup;
}

export function GroupHeader({ group }: GroupHeaderProps) {
  return (
    <header className="text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-gold-dark">
        Amigo Secreto
      </p>
      <h1 className="mt-2 text-3xl font-bold text-wine">{group.name}</h1>
      {(group.eventDate || group.budget) && (
        <dl className="mt-4 flex flex-wrap justify-center gap-3 text-sm">
          {group.eventDate && (
            <div className="rounded-full bg-white px-4 py-2 shadow-sm ring-1 ring-gold/30">
              <dt className="sr-only">Data</dt>
              <dd>{formatEventDate(group.eventDate)}</dd>
            </div>
          )}
          {group.budget && (
            <div className="rounded-full bg-white px-4 py-2 shadow-sm ring-1 ring-gold/30">
              <dt className="inline">Valor sugerido: </dt>
              <dd className="inline font-semibold">{group.budget}</dd>
            </div>
          )}
        </dl>
      )}
    </header>
  );
}
