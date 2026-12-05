import { CopyButton } from "@/components/CopyButton";
import {
  WhatsAppShareLink,
  groupInviteMessage,
} from "@/components/WhatsAppShareLink";

interface GroupCreatedSuccessProps {
  groupName: string;
  publicUrl: string;
  adminUrl: string;
}

function Sparkle({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 fill-tinsel ${className}`}
    >
      <path d="M12 0c.9 6.4 4.7 10.2 12 12-7.3 1.8-11.1 5.6-12 12-.9-6.4-4.7-10.2-12-12C7.3 10.2 11.1 6.4 12 0Z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0"
    >
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function GroupCreatedSuccess({
  groupName,
  publicUrl,
  adminUrl,
}: GroupCreatedSuccessProps) {
  const shareMessage = groupInviteMessage(groupName, publicUrl);

  return (
    <section className="flex flex-col gap-8" aria-labelledby="success-title">
      <header className="flex flex-col items-center gap-3 text-center">
        <h1
          id="success-title"
          className="flex items-center gap-3 text-3xl font-semibold text-berry sm:text-4xl"
        >
          <Sparkle className="size-4 -rotate-12 sm:size-5" />
          Tudo pronto!
          <Sparkle className="size-5 rotate-6 sm:size-6" />
        </h1>
        <p className="max-w-[34rem] text-[1.0625rem] leading-relaxed text-pretty text-holly-deep">
          O amigo secreto <strong className="text-ink">{groupName}</strong> foi
          criado e o sorteio já foi feito. Agora é só compartilhar o link com a
          família.
        </p>
      </header>

      <div className="tin-panel flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold text-holly">
            Link para a família
          </h2>
          <p className="mt-1 text-[0.9375rem] leading-normal text-pretty text-holly-deep">
            Cada pessoa abre este link, escolhe o próprio nome e descobre quem
            tirou.
          </p>
        </div>
        <p className="tin-url">{publicUrl}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <CopyButton
            value={publicUrl}
            label="Copiar link"
            className="tin-btn-secondary"
          />
          <WhatsAppShareLink
            message={shareMessage}
            className="tin-btn-whatsapp"
          />
        </div>
      </div>

      <div className="tin-panel-alert flex flex-col gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-berry">
            <LockIcon />
            Seu link secreto de admin
          </h2>
          <p className="mt-1 text-[0.9375rem] leading-normal text-pretty text-ink">
            Guarde este link em um lugar seguro e não compartilhe com ninguém.
            Ele dá acesso ao painel do grupo e{" "}
            <strong className="text-berry">não será mostrado de novo</strong>.
          </p>
        </div>
        <p className="tin-url">{adminUrl}</p>
        <CopyButton
          value={adminUrl}
          label="Copiar link de admin"
          className="tin-btn-berry sm:self-start"
        />
      </div>
    </section>
  );
}
