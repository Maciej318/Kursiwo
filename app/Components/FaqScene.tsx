import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { FaqItem } from '../data/faq';
import BrushLabel from './BrushLabel';

/**
 * Położenie dymka na szerokich ekranach (xl): lewa/prawa kolumna wokół kury.
 * Pełne nazwy klas, aby Tailwind je wykrył. Poniżej xl dymki układają się w listę.
 */
const placements = [
  { side: 'left', grid: 'xl:col-start-1 xl:row-start-1', offset: 'xl:mr-4' },
  { side: 'right', grid: 'xl:col-start-3 xl:row-start-1', offset: 'xl:ml-4' },
  { side: 'left', grid: 'xl:col-start-1 xl:row-start-2', offset: 'xl:mr-0' },
  { side: 'right', grid: 'xl:col-start-3 xl:row-start-2', offset: 'xl:ml-0' },
  { side: 'left', grid: 'xl:col-start-1 xl:row-start-3', offset: 'xl:mr-4' },
  { side: 'right', grid: 'xl:col-start-3 xl:row-start-3', offset: 'xl:ml-4' },
] as const;

function Bubble({
  item,
  index,
  side,
}: {
  item: FaqItem;
  index: number;
  side: 'left' | 'right';
}) {
  // Ogonek dymka: pod xl wskazuje w górę (na kurę), od xl w bok, w stronę kury.
  const tail =
    side === 'left'
      ? 'left-8 -top-2 border-l border-t xl:left-auto xl:-right-2 xl:top-1/2 xl:-translate-y-1/2 xl:border-l-0 xl:border-t-0 xl:border-r xl:border-b'
      : 'left-8 -top-2 border-l border-t xl:-left-2 xl:top-1/2 xl:-translate-y-1/2';

  return (
    <div className="animate-fade-up" style={{ animationDelay: `${index * 110}ms` }}>
      <div
        className={`${index % 2 === 0 ? 'animate-float-soft' : ''} h-full`}
        style={index % 2 === 0 ? { animationDelay: `${index * 400}ms` } : undefined}
      >
        <article
          aria-labelledby={`faq-q-${item.id}`}
          className="relative h-full bg-[#f9f8f3] border border-stone-200/80 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all p-4 sm:p-5"
        >
          <span
            aria-hidden="true"
            className={`absolute w-4 h-4 rotate-45 bg-[#f9f8f3] border-stone-200/80 ${tail}`}
          />
          <h3 id={`faq-q-${item.id}`} className="font-black text-stone-900 text-base sm:text-lg leading-snug mb-2">
            <span className="text-red-600" aria-hidden="true">
              Q.{' '}
            </span>
            {item.question}
          </h3>
          <p className="text-stone-700 text-sm leading-relaxed">{item.answer}</p>
          {item.link && (
            <Link
              href={item.link.href}
              className="mt-3 inline-flex items-center space-x-1.5 text-sm font-bold text-red-600 hover:text-red-700 transition-colors focus:outline-none focus-visible:underline"
            >
              <span>{item.link.label}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          )}
        </article>
      </div>
    </div>
  );
}

/** Scena FAQ: kura z logo pośrodku, pytania i odpowiedzi w dymkach dookoła. */
export default function FaqScene({ items }: { items: FaqItem[] }) {
  const bubbles = items.slice(0, placements.length);

  return (
    <section
      aria-label="Najczęstsze pytania"
      className="mx-4 sm:mx-8 my-6 sm:my-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-[1fr_minmax(0,19rem)_1fr] xl:grid-rows-3 xl:gap-x-6 xl:gap-y-6 items-stretch"
    >
      {/* Kura: na telefonie i tablecie nad dymkami, od xl w centrum sceny */}
      <div className="sm:col-span-2 xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:row-span-3 flex flex-col items-center justify-center py-2">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute w-52 h-52 sm:w-64 sm:h-64 xl:w-72 xl:h-72 rounded-full border border-red-700/20"
          />
          {/* pionowy napis 質問 (pytanie) */}
          <span
            aria-hidden="true"
            className="absolute -right-6 sm:-right-8 top-2 [writing-mode:vertical-rl] text-lg sm:text-xl font-black tracking-[0.3em] text-stone-900/70 [font-family:var(--font-noto-serif-jp),serif]"
          >
            質問
          </span>
          <div className="relative w-52 h-52 sm:w-64 sm:h-64 xl:w-72 xl:h-72 animate-float-soft">
            <Image
              src="/MainLogo.png"
              alt="Kura Kursiwo w stroju samuraja, z logo „学ぶ”, odpowiada na pytania"
              fill
              priority
              sizes="(min-width: 1280px) 288px, (min-width: 640px) 256px, 208px"
              className="object-contain drop-shadow-xl"
            />
          </div>
        </div>
        <BrushLabel text="Zapytaj kurę" size="md" className="mt-2" />
        <p className="mt-3 text-xs font-bold uppercase tracking-[0.25em] text-stone-500">Q &amp; A · 問答</p>
      </div>

      {bubbles.map((item, i) => (
        <div
          key={item.id}
          className={`${placements[i].grid} ${placements[i].offset} flex flex-col justify-center`}
        >
          <Bubble item={item} index={i} side={placements[i].side} />
        </div>
      ))}
    </section>
  );
}
