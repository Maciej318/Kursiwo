import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, HelpCircle } from "lucide-react";
import BrushLabel from "../Components/BrushLabel";
import ButtonLink from "../Components/ButtonLink";
import CtaBand from "../Components/CtaBand";
import PageLayout from "../Components/PageLayout";
import PaintStroke from "../Components/PaintStroke";

export const metadata: Metadata = {
  title: "O nas – Kursiwo",
  description:
    "Poznaj zespół stojący za Kursiwo. Uczymy się, dzielimy wiedzą i staramy się nie machać mieczem na oślep.",
};

/** Kanji wyświetlane czcionką Noto Serif JP (zmienna z layout.tsx). */
const serifJp = "[font-family:var(--font-noto-serif-jp),serif]";

const mission = [
  {
    kanji: "学",
    reading: "manabu · uczyć się",
    title: "Ułatwiamy naukę",
    text: "Dobry kurs to taki, który prowadzi za rękę, ale nie robi za Ciebie pompek. Dbamy, żeby droga do wiedzy była jasna.",
  },
  {
    kanji: "伝",
    reading: "tsutaeru · przekazywać",
    title: "Dzielimy się wiedzą",
    text: "Tajna technika, której nikomu nie pokazujesz, jest tylko ciekawostką. My wolimy ją opisać i udostępnić.",
  },
  {
    kanji: "磨",
    reading: "migaku · szlifować",
    title: "Zdobywamy umiejętności",
    text: "Każdy kurs to kolejny poziom wtajemniczenia. Zaczynasz jako nowicjusz, a kończysz jako ktoś, kto wie, co robi (zwykle).",
  },
];

const code = [
  {
    kanji: "一",
    title: "Najpierw dokumentacja, potem miecz.",
    text: "Na tej ścieżce wiedzy nie machamy mieczem na oślep. Najpierw czytamy instrukcję.",
  },
  {
    kanji: "二",
    title: "Błąd to nauczyciel.",
    text: "Czasem wyjątkowo surowy i bolesny, ale zawsze przy okazji uczy czegoś nowego.",
  },
  {
    kanji: "三",
    title: "Wiedza jak herbata: lepsza w towarzystwie.",
    text: "Im więcej osób się nią dzieli, tym lepiej smakuje, a kursy mają być dla każdego.",
  },
  {
    kanji: "四",
    title: "Mistrz też był kiedyś nowicjuszem.",
    text: "I też wpisywał błąd z konsoli w wyszukiwarkę. Nikogo za to nie oceniamy.",
  },
];

const facts = [
  { value: "0 zł", label: "kosztuje każdy kurs" },
  { value: "24/7", label: "dojo jest otwarte" },
  { value: "1", label: "kura-sensei" },
];

function SectionTitle({ id, title, kicker }: { id: string; title: string; kicker: string }) {
  return (
    <div className="mb-8 flex flex-col items-center text-center">
      <span aria-hidden="true" className={`text-sm font-black tracking-[0.4em] text-red-600 ${serifJp}`}>
        {kicker}
      </span>
      <div className="mt-1 flex items-center space-x-2">
        <PaintStroke />
        <h2 id={id} className="text-2xl sm:text-3xl lg:text-4xl font-black text-stone-900 tracking-tight">
          {title}
        </h2>
      </div>
    </div>
  );
}

export default function AboutPage() {
  return (
    <PageLayout>
      {/* ---------------- HERO ---------------- */}
      <section className="relative mx-4 sm:mx-8 mt-4 overflow-hidden rounded-[28px] border border-stone-300/60 shadow-[0_20px_50px_-25px_rgba(60,40,20,0.35)]">
        <Image src="/HeroBg.png" alt="" fill priority sizes="100vw" className="object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-[#f6f4ee] via-[#f6f4ee]/85 to-[#f6f4ee]/20" />

        <div className="relative grid items-center gap-10 px-6 py-12 sm:px-10 md:grid-cols-[1.15fr_1fr] lg:px-16 lg:py-16">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <BrushLabel text="道 · Ścieżka" className="mb-6" />
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.05] tracking-tight text-stone-900 text-balance">
              Poznaj dojo, w którym powstaje <span className="text-red-600">Kursiwo</span>
            </h1>
            <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed font-medium text-stone-700">
              Jesteśmy zespołem, który tworzy Kursiwo i rozwija je z myślą o ludziach, którzy chcą się uczyć. Naszą
              kataną jest kod, a naszym dojo: edytor tekstu.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
              <ButtonLink href="/kursy">
                <span>Przeglądaj kursy</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/faq" variant="secondary">
                <HelpCircle className="w-5 h-5" aria-hidden="true" />
                <span>Zapytaj kurę</span>
              </ButtonLink>
            </div>
          </div>

          <div className="relative flex items-center justify-center py-4">
            <div
              aria-hidden="true"
              className="absolute h-64 w-64 sm:h-80 sm:w-80 lg:h-[23rem] lg:w-[23rem] rounded-full border border-red-700/25"
            />
            <span
              aria-hidden="true"
              className={`absolute right-0 top-0 sm:right-4 [writing-mode:vertical-rl] text-xl sm:text-2xl font-black tracking-[0.35em] text-stone-900/80 ${serifJp}`}
            >
              学び続ける
            </span>
            <div className="relative h-60 w-60 sm:h-80 sm:w-80 lg:h-96 lg:w-96 animate-float-soft">
              <Image
                src="/MainLogo.png"
                alt="Kura-samuraj, maskotka Kursiwo"
                fill
                priority
                sizes="(min-width: 1024px) 384px, (min-width: 640px) 320px, 240px"
                className="object-contain drop-shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- KIM JESTEŚMY ---------------- */}
      <section className="mx-4 sm:mx-8 my-14 sm:my-20" aria-labelledby="historia-heading">
        <SectionTitle id="historia-heading" title="Kim jesteśmy?" kicker="私たち" />

        <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[auto_1fr] md:items-stretch">
          {/* zwój (kakejiku) z pionowym napisem „jedno spotkanie, jedna szansa” */}
          <div
            aria-hidden="true"
            className="mx-auto hidden md:flex w-24 flex-col items-center rounded-sm bg-[#efe7d8] shadow-md ring-1 ring-stone-300"
          >
            <span className="h-3 w-full rounded-t-sm bg-stone-800" />
            <span
              className={`flex-1 py-6 [writing-mode:vertical-rl] text-3xl font-black tracking-[0.4em] text-stone-900 ${serifJp}`}
            >
              一期一会
            </span>
            <span
              className={`mb-4 flex h-8 w-8 items-center justify-center rounded-sm bg-red-600 text-sm font-black text-white ${serifJp}`}
            >
              鶏
            </span>
            <span className="h-3 w-full rounded-b-sm bg-stone-800" />
          </div>

          <div className="relative rounded-3xl border border-stone-200/70 bg-[#f9f8f3] p-6 sm:p-10 shadow-sm">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 left-6 hidden sm:block text-[7rem] leading-none font-black text-red-600/20"
            >
              „
            </span>
            <p className="relative text-xl sm:text-2xl lg:text-[1.7rem] font-bold leading-snug text-stone-900">
              Jesteśmy twórcami platformy Kursiwo. Nie będziemy zmyślać Ci tu wielkich tytułów ani legendarnych
              osiągnięć, bo prawdziwy mistrz nie musi się chwalić, a my po prostu robimy swoje.
            </p>
            <div className="mt-6 h-px w-24 bg-red-600" />
            <div className="mt-6 grid gap-5 sm:grid-cols-2 text-sm sm:text-base leading-relaxed text-stone-700">
              <p>
                Wierzymy, że nauka powinna być przyjemna, dostępna i trochę zabawna. Każdy kurs to kolejny poziom
                wtajemniczenia. Każdy błąd to lekcja, choć czasem wyjątkowo bolesna.
              </p>
              <p>
                Platformę rozwijamy krok po kroku. Część rzeczy jeszcze dopracowujemy i uczciwie to mówimy. Wolimy
                powoli, ale solidnie niż szybko i na oślep.
              </p>
            </div>
          </div>
        </div>

        <dl className="mx-auto mt-8 grid max-w-5xl grid-cols-3 divide-x divide-stone-300 rounded-2xl border border-stone-200/70 bg-white/50">
          {facts.map((f) => (
            <div key={f.label} className="flex flex-col-reverse items-center px-2 py-5 text-center">
              <dt className="mt-1 text-[11px] sm:text-sm font-bold text-stone-600">{f.label}</dt>
              <dd className="text-2xl sm:text-4xl font-black text-red-600">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------------- MISJA ---------------- */}
      <section className="mx-4 sm:mx-8 my-14 sm:my-20" aria-labelledby="misja-heading">
        <SectionTitle id="misja-heading" title="Nasza misja" kicker="使命" />

        <ul className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
          {mission.map(({ kanji, reading, title, text }, i) => (
            <li
              key={title}
              className="group animate-fade-up relative overflow-hidden rounded-3xl border border-stone-200/70 bg-[#f9f8f3] p-6 sm:p-7 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
              style={{ animationDelay: `${i * 120}ms` }}
            >
              {/* duży, blady znak w tle */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-8 -right-3 text-[9rem] leading-none font-black text-stone-900/[0.04] ${serifJp}`}
              >
                {kanji}
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-red-600 transition-transform duration-300 group-hover:scale-x-100"
              />

              <div className="flex items-center justify-between">
                {/* pieczęć hanko */}
                <span
                  aria-hidden="true"
                  className={`flex h-14 w-14 -rotate-3 items-center justify-center rounded-lg bg-red-600 text-3xl font-black text-white shadow-md ring-4 ring-red-600/15 ${serifJp}`}
                >
                  {kanji}
                </span>
                <span aria-hidden="true" className="text-4xl font-black text-stone-200">
                  0{i + 1}
                </span>
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-red-600">{reading}</p>
              <h3 className="mt-1 text-xl font-black text-stone-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- KODEKS ---------------- */}
      <section
        className="relative mx-4 sm:mx-8 my-14 sm:my-20 overflow-hidden rounded-[28px] bg-stone-900 px-6 py-12 sm:px-10 lg:px-16 lg:py-16"
        aria-labelledby="kodeks-heading"
      >
        <Image src="/Info.png" alt="" fill sizes="100vw" className="object-cover object-center opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-stone-900/70 via-stone-900/85 to-stone-900" />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -right-4 top-6 [writing-mode:vertical-rl] text-[6rem] sm:text-[8rem] leading-none font-black text-white/[0.05] ${serifJp}`}
        >
          武士道
        </span>

        <div className="relative">
          <div className="mb-10 flex flex-col items-center text-center">
            <BrushLabel text="掟 · Kodeks" size="sm" />
            <h2 id="kodeks-heading" className="mt-4 text-3xl sm:text-4xl font-black tracking-tight text-white">
              Kodeks Kursiwo
            </h2>
            <p className="mt-3 max-w-xl text-sm sm:text-base text-stone-300">
              Cztery zasady, których trzymamy się przy pracy. Nie wyryliśmy ich w kamieniu, ale w dokumentacji.
            </p>
          </div>

          <ol className="relative mx-auto grid max-w-5xl gap-x-12 gap-y-8 md:grid-cols-2">
            {code.map(({ kanji, title, text }) => (
              <li key={kanji} className="flex items-start gap-5">
                <span
                  aria-hidden="true"
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-red-500 text-2xl font-black text-red-500 ${serifJp}`}
                >
                  {kanji}
                </span>
                <div className="border-b border-white/10 pb-6">
                  <h3 className="text-lg font-extrabold text-white">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-300">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <CtaBand
        title="Gotowy na pierwszy krok?"
        text="Dojo jest otwarte. Wybierz kurs z katalogu i zacznij swoją ścieżkę."
      >
        <ButtonLink href="/kursy">
          <span>Przeglądaj kursy</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </ButtonLink>
      </CtaBand>
    </PageLayout>
  );
}
