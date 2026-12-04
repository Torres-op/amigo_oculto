import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-gold">
        Natal em família
      </p>
      <h1 className="text-4xl font-bold text-wine">Amigo Secreto</h1>
      <p className="text-lg leading-relaxed text-foreground/80">
        Crie o grupo, compartilhe o link no WhatsApp e cada pessoa descobre
        quem tirou na hora.
      </p>
      <Link href="/criar" className="btn-primary w-full sm:w-auto">
        Criar amigo secreto
      </Link>
    </main>
  );
}
