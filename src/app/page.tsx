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
      "Informe os nomes da família e quem não pode se tirar. O sorteio acontece na hora.",
  },
  {
    title: "Mande o link no WhatsApp",
    description:
      "Cada pessoa abre o link, escolhe o próprio nome e confirma pelo e\u2011mail.",
  },
  {
    title: "Descubra e monte sua lista",
    description:
      "Veja quem você tirou e adicione desejos para quem tirou você se inspirar.",
  },
];

const HIGHLIGHTS = [
  "Sem cadastro e sem senha",
  "Ninguém precisa esperar os outros",
  "Nem o organizador vê os pares",
];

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
            <SeesawText className="w-full">
              <SubtituloMundao />
            </SeesawText>
          </div>
        </header>

        <div className="relative -mt-[calc(min(92%,38rem)*0.15)] rounded-card bg-parchment px-5 pt-[calc(min(92%,38rem)*0.15+2.5rem)] pb-8 shadow-tin sm:px-10 sm:pb-12 lg:px-14">
          <section className="flex flex-col items-center gap-6 text-center">
            <p className="max-w-[34rem] text-[1.0625rem] leading-relaxed text-holly-deep sm:text-lg">
              Organize o amigo secreto da família em poucos minutos. Cada
              pessoa descobre quem tirou direto pelo celular.
            </p>
            <Link
              href="/criar"
              className="inline-flex min-h-13 w-full items-center justify-center rounded-xl bg-berry px-8 py-3.5 text-[1.0625rem] font-semibold text-snow shadow-shelf transition-[translate,box-shadow,background-color] duration-100 ease-out hover:bg-berry-deep focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-holly-deep active:translate-y-1 active:shadow-shelf-pressed motion-reduce:transition-none sm:w-auto"
            >
              Criar amigo secreto
            </Link>
            <ul className="flex flex-wrap justify-center gap-2.5 pt-1">
              {HIGHLIGHTS.map((highlight) => (
                <li
                  key={highlight}
                  className="rounded-full border-2 border-holly bg-parchment px-3.5 py-1 text-[0.9375rem] text-holly-deep"
                >
                  {highlight}
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="how-it-works"
            className="mt-12 flex flex-col gap-6"
          >
            <h2
              id="how-it-works"
              className="text-center text-3xl font-semibold text-holly sm:text-4xl"
            >
              Como funciona
            </h2>
            <ol className="grid gap-5 md:grid-cols-3 md:gap-4">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className={`flex items-start gap-3.5 rounded-2xl border-2 bg-snow p-4 ${index === 1 ? "border-berry shadow-step-berry" : "border-holly shadow-step"}`}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-berry font-display text-xl font-semibold text-snow"
                  >
                    {index + 1}
                  </span>
                  <div className="text-left">
                    <h3 className="text-[1.0625rem] leading-snug font-semibold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-[0.9375rem] leading-normal text-holly-deep">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
    </>
  );
}
