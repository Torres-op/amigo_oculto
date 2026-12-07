import Link from "next/link";
import { NoticeCard, PageShell } from "@/components/PageShell";

export default function NotFound() {
  return (
    <PageShell>
      <NoticeCard
        title="Página não encontrada"
        actions={
          <Link href="/" className="tin-btn-primary">
            Ir para o início
          </Link>
        }
      >
        <p>
          Confira se o link está completo. Se ele veio pelo WhatsApp, tente
          copiar e colar o endereço inteiro no navegador.
        </p>
      </NoticeCard>
    </PageShell>
  );
}
