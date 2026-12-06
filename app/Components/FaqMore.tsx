import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { FaqItem } from '../data/faq';

/** Dodatkowe pytania w rozwijanej liście (natywne <details>, w pełni dostępne z klawiatury). */
export default function FaqMore({ items }: { items: FaqItem[] }) {
  return (
    <section aria-labelledby="faq-more" className="mx-4 sm:mx-8 my-8 sm:my-10 max-w-3xl">
      <h2 id="faq-more" className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight mb-4">
        Jeszcze kilka pytań do kury
      </h2>
      <div className="space-y-3">
        {items.map((item) => (
          <details
            key={item.id}
            className="group bg-[#f9f8f3] border border-stone-200/80 rounded-2xl shadow-sm open:shadow-md transition-shadow"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-extrabold text-stone-900 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50 [&::-webkit-details-marker]:hidden">
              <span>{item.question}</span>
              <ChevronDown
                className="w-5 h-5 shrink-0 text-stone-600 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="px-5 pb-4 text-sm text-stone-700 leading-relaxed">
              <p>{item.answer}</p>
              {item.link && (
                <Link href={item.link.href} className="mt-2 inline-block font-bold text-red-600 hover:text-red-700">
                  {item.link.label}
                </Link>
              )}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
