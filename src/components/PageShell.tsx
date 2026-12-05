import type { ReactNode } from "react";

interface PageShellProps {
  children: ReactNode;
}

export function PageShell({ children }: PageShellProps) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:py-12">
      {children}
    </main>
  );
}

export function LoadingCard() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Carregando...</span>
      <div
        aria-hidden="true"
        className="flex animate-pulse flex-col items-center gap-3 motion-reduce:animate-none"
      >
        <div className="h-3 w-28 rounded-full bg-gold/30" />
        <div className="h-8 w-56 rounded-full bg-wine/15" />
      </div>
      <div
        aria-hidden="true"
        className="card flex animate-pulse flex-col gap-3 motion-reduce:animate-none"
      >
        <div className="h-4 w-1/3 rounded-full bg-foreground/10" />
        <div className="h-12 rounded-xl bg-foreground/5" />
        <div className="h-12 rounded-xl bg-foreground/5" />
        <div className="h-12 rounded-xl bg-foreground/5" />
      </div>
    </div>
  );
}

interface NoticeCardProps {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}

export function NoticeCard({ title, children, actions }: NoticeCardProps) {
  return (
    <section className="card flex flex-col gap-4 text-center">
      <h1 className="text-2xl font-bold text-wine">{title}</h1>
      <div className="text-base leading-relaxed text-foreground/80">
        {children}
      </div>
      {actions && <div className="flex flex-col gap-3">{actions}</div>}
    </section>
  );
}
