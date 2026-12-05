import Image from "next/image";
import Link from "next/link";
import SeesawText from "@/components/SeesawText";
import Snowfall from "@/components/Snowfall";
import { SubtituloMundao } from "@/components/SubtituloMundao";
import { TabletopBackground } from "@/components/TabletopBackground";
import seal from "../../public/selo-los-torres-lustosa.png";

const STEPS = [
  {
    title: "Crie o grupo",
    description:
      "Informe os nomes, a data e quem não pode se tirar. O sorteio acontece na hora e você recebe um link de admin só seu.",
    cardTilt: "-rotate-[0.6deg]",
    stampTilt: "rotate-[5deg]",
  },
  {
    title: "Mande o link no WhatsApp",
    description:
      "Cada pessoa abre o link, escolhe o próprio nome e confirma com um código que chega no e‑mail.",
    cardTilt: "rotate-[0.5deg]",
    stampTilt: "-rotate-[6deg]",
  },
  {
    title: "Descubra e monte sua lista",
    description:
      "Veja quem você tirou e monte sua lista de desejos para inspirar quem tirou você.",
    cardTilt: "-rotate-[0.4deg]",
    stampTilt: "rotate-[4deg]",
  },
];

const HIGHLIGHTS = [
  "Nem o organizador vê os pares",
  "Sem cadastro, sem senha",
  "Ninguém espera ninguém",
];

function CreateGroupLink() {
  return (
    <Link
      href="/criar"
      className="inline-flex min-h-13 w-full items-center justify-center rounded-xl bg-berry px-8 py-3.5 text-[1.0625rem] font-semibold text-snow shadow-shelf transition-[translate,box-shadow,background-color] duration-100 ease-out hover:bg-berry-deep focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-holly-deep active:translate-y-1 active:shadow-shelf-pressed motion-reduce:transition-none sm:w-auto"
    >
      Criar amigo secreto
    </Link>
  );
}

function StarGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      className="size-3 shrink-0 text-holly"
    >
      <path
        d="M6 0.5 7.3 4.7 11.5 6 7.3 7.3 6 11.5 4.7 7.3 0.5 6 4.7 4.7Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function Home() {
  return (
    <>
      <TabletopBackground />
      <Snowfall />
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col px-3 pt-6 pb-10 sm:px-6 sm:pt-10">
        <header className="relative z-20 mx-auto w-[92%] max-w-[38rem]">
          <h1>
            <Image
              src={seal}
              alt="Amigo Secreto Los Torres Lustosa"
              preload
              sizes="(min-width: 690px) 38rem, 92vw"
              className="h-auto w-full drop-shadow-seal"
            />
          </h1>
          <div className="absolute inset-x-[4%] top-[73%]">
            <SeesawText className="w-full" angle={1.2} zoom={0.01} duration={7}>
              <SubtituloMundao />
            </SeesawText>
          </div>
        </header>

        <div className="relative -mt-[calc(min(92%,38rem)*0.15)] rounded-card bg-parchment px-5 pt-[calc(min(92%,38rem)*0.15+2.5rem)] pb-8 shadow-tin sm:px-10 sm:pb-12 lg:px-14">
          <section className="flex flex-col items-center gap-6 text-center">
            <p className="max-w-[34rem] text-[1.0625rem] leading-relaxed text-pretty text-holly-deep sm:text-lg">
              Sorteie o amigo secreto da família na hora. Cada pessoa descobre
              quem tirou direto pelo celular, sem esperar ninguém.
            </p>
            <CreateGroupLink />
            <div className="flex flex-col items-center gap-3 pt-1">
              <ul className="flex flex-wrap justify-center gap-2">
                {HIGHLIGHTS.map((highlight) => (
                  <li
                    key={highlight}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-holly bg-parchment px-3 py-0.5 text-[0.9375rem] text-holly-deep"
                  >
                    <StarGlyph />
                    {highlight}
                  </li>
                ))}
              </ul>
              <p className="text-sm text-holly-deep">
                <span className="inline-block">Já está num grupo?</span>{" "}
                <span className="inline-block">
                  Abra o link que chegou no WhatsApp.
                </span>
              </p>
            </div>
          </section>

          <section
            aria-labelledby="how-it-works"
            className="mt-12 flex flex-col gap-6"
          >
            <h2
              id="how-it-works"
              className="text-center text-3xl font-semibold text-balance text-holly sm:text-4xl"
            >
              Como funciona
            </h2>
            <ol className="grid gap-5 lg:grid-cols-3">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className={`flex items-start gap-3.5 rounded-2xl border-2 border-holly bg-biscuit p-4 shadow-step lg:flex-col lg:gap-3 lg:p-5 ${step.cardTilt}`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative flex size-11 shrink-0 items-center justify-center rounded-full bg-berry font-display text-xl font-semibold text-snow ${step.stampTilt}`}
                  >
                    <span className="absolute inset-[3px] rounded-full border border-dashed border-snow" />
                    {index + 1}
                  </span>
                  <div className="text-left">
                    <h3 className="text-[1.0625rem] leading-snug font-semibold text-balance text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1 max-w-prose text-[0.9375rem] leading-normal text-pretty text-holly-deep">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="mt-12 flex flex-col items-center gap-4 text-center">
            <p className="font-display text-2xl font-semibold text-holly sm:text-3xl">
              Bora sortear?
            </p>
            <CreateGroupLink />
          </div>
        </div>
      </main>
    </>
  );
}
