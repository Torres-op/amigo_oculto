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
            Se você recebeu o link pelo WhatsApp, confira se o endereço está
            completo: às vezes o WhatsApp corta o final do link.
          </p>
          <p className="font-semibold text-ink">
            Não crie um grupo novo: peça o link a quem organizou.
          </p>
        </div>
        <div className="mt-2 flex w-full flex-col items-center gap-2">
          <a
            href="https://wa.me/"
            className="tin-btn-primary w-full sm:w-auto sm:min-w-72"
          >
            Voltar ao WhatsApp
          </a>
          <Link href="/" className="tin-link-block text-[0.9375rem]">
            Ir para o início
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
