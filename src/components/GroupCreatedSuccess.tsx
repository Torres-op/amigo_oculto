import { CopyButton } from "@/components/CopyButton";
import { WhatsAppShareLink } from "@/components/WhatsAppShareLink";

interface GroupCreatedSuccessProps {
  groupName: string;
  publicUrl: string;
  adminUrl: string;
}

export function GroupCreatedSuccess({
  groupName,
  publicUrl,
  adminUrl,
}: GroupCreatedSuccessProps) {
  const shareMessage = `Vamos fazer o amigo secreto "${groupName}"! Escolha o seu nome e descubra quem você tirou: ${publicUrl}`;

  return (
    <section className="flex flex-col gap-6" aria-labelledby="success-title">
      <header className="text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-gold">
          Sorteio realizado
        </p>
        <h1 id="success-title" className="mt-2 text-3xl font-bold text-wine">
          Tudo pronto!
        </h1>
        <p className="mt-3 text-base leading-relaxed text-foreground/80">
          O amigo secreto <strong>{groupName}</strong> foi criado e o sorteio
          já foi feito. Agora é só compartilhar o link com a família.
        </p>
      </header>

      <div className="card flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-pine">
            Link para a família
          </h2>
          <p className="mt-1 text-sm text-foreground/70">
            Cada pessoa abre este link, escolhe o próprio nome e descobre quem
            tirou.
          </p>
        </div>
        <p className="break-all rounded-xl bg-background px-4 py-3 font-mono text-sm">
          {publicUrl}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <CopyButton value={publicUrl} label="Copiar link" />
          <WhatsAppShareLink message={shareMessage} />
        </div>
      </div>

      <div className="card flex flex-col gap-4 border-wine/30 bg-wine/5">
        <div>
          <h2 className="text-lg font-semibold text-wine">
            Seu link secreto de admin
          </h2>
          <p className="mt-1 text-sm text-foreground/80">
            Guarde este link em um lugar seguro e não compartilhe com ninguém.
            Ele dá acesso ao painel do grupo e{" "}
            <strong>não será mostrado de novo</strong>.
          </p>
        </div>
        <p className="break-all rounded-xl bg-white px-4 py-3 font-mono text-sm">
          {adminUrl}
        </p>
        <CopyButton value={adminUrl} label="Copiar link de admin" />
      </div>
    </section>
  );
}
