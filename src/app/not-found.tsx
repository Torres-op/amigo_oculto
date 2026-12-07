import Link from "next/link";
import { PageShell } from "@/components/PageShell";

export default function NotFound() {
  return (
    <PageShell>
      <section
        className="flex flex-col items-center gap-4 text-center"
        aria-labelledby="not-found-title"
      >
        <h1
          id="not-found-title"
          className="text-3xl font-semibold text-balance text-holly sm:text-4xl"
        >
          Página não encontrada
        </h1>
        <div className="flex max-w-[32rem] flex-col gap-3 text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
          <p>
            Se você recebeu o link pelo WhatsApp, peça o link de novo para quem
            organizou.
          </p>
          <p>
            Ou confira se o endereço está completo: às vezes o WhatsApp corta o
            final do link.
          </p>
        </div>
        <Link
          href="/"
          className="tin-btn-secondary mt-2 w-full sm:w-auto sm:min-w-72"
        >
          Ir para o início
        </Link>
      </section>
    </PageShell>
  );
}
