import type { ReactNode } from "react";
import { FamilySeal } from "@/components/FamilySeal";
import SeesawText from "@/components/SeesawText";
import { SubtituloMundao } from "@/components/SubtituloMundao";
import { TabletopBackground } from "@/components/TabletopBackground";

interface PageShellProps {
  children: ReactNode;
  size?: "md" | "lg";
}

const WIDTHS = {
  md: "max-w-[40rem]",
  lg: "max-w-[48rem]",
};

export function PageShell({ children, size = "md" }: PageShellProps) {
  return (
    <>
      <TabletopBackground />
      <main
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col px-3 pt-6 pb-10 sm:px-6 sm:pt-10 ${WIDTHS[size]}`}
      >
        <FamilySeal
          decorative
          overlay={
            <SeesawText className="w-full" angle={1.2} zoom={0.01} duration={7}>
              <SubtituloMundao />
            </SeesawText>
          }
        />
        <div className="relative -mt-[calc(min(64%,20rem)*0.08)] tin-card">
          <div className="flex flex-col gap-8 pt-6 sm:pt-4">{children}</div>
        </div>
      </main>
    </>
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
        <div className="h-3 w-28 rounded-full bg-biscuit" />
        <div className="h-8 w-56 rounded-full bg-biscuit" />
      </div>
      <div
        aria-hidden="true"
        className="flex animate-pulse flex-col gap-3 motion-reduce:animate-none"
      >
        <div className="h-4 w-1/3 rounded-full bg-biscuit" />
        <div className="h-12 rounded-xl border-2 border-biscuit bg-snow" />
        <div className="h-12 rounded-xl border-2 border-biscuit bg-snow" />
        <div className="h-12 rounded-xl border-2 border-biscuit bg-snow" />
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
    <section className="flex flex-col items-center gap-4 text-center">
      <h1 className="text-3xl font-semibold text-balance text-holly sm:text-4xl">
        {title}
      </h1>
      <div className="max-w-[32rem] text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
        {children}
      </div>
      {actions && (
        <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:min-w-72">
          {actions}
        </div>
      )}
    </section>
  );
}
