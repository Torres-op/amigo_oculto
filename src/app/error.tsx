"use client";

import Link from "next/link";
import { useEffect } from "react";
import { NoticeCard, PageShell } from "@/components/PageShell";

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageShell>
      <NoticeCard
        title="Algo deu errado"
        actions={
          <>
            <button type="button" onClick={() => retry()} className="tin-btn-primary">
              Tentar de novo
            </button>
            <Link href="/" className="tin-btn-secondary">
              Ir para o início
            </Link>
          </>
        }
      >
        <p>
          Não conseguimos carregar esta página agora. Verifique sua conexão e
          tente de novo em instantes.
        </p>
      </NoticeCard>
    </PageShell>
  );
}
