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
    <div
      role="status"
      className="card flex min-h-40 items-center justify-center text-foreground/60"
    >
      Carregando...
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
