import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import ButtonLink from './ButtonLink';

/** Stan pusty „Moich kursów” – widoczny, gdy użytkownik nie ma jeszcze zapisanych kursów. */
export default function MyCoursesEmpty() {
  return (
    <section
      aria-label="Brak zapisanych kursów"
      className="mx-4 sm:mx-8 my-6 sm:my-8 relative overflow-hidden rounded-2xl border border-stone-200/60 bg-[#f9f8f3] shadow-sm"
    >
      <div className="relative flex flex-col md:flex-row items-center gap-6 md:gap-10 px-6 sm:px-10 py-10 sm:py-12">
        <div className="relative w-44 h-44 sm:w-56 sm:h-56 shrink-0 animate-float-soft">
          <Image
            src="/MainLogo.png"
            alt="Kura Kursiwo z książką i pędzlem"
            fill
            sizes="(min-width: 640px) 224px, 176px"
            className="object-contain drop-shadow-xl"
          />
        </div>

        <div className="text-center md:text-left max-w-lg">
          <p className="text-xs font-extrabold tracking-[0.25em] text-red-600 uppercase mb-2">
            Puste dojo
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight mb-3">
            Nie masz jeszcze żadnych kursów
          </h2>
          <p className="text-stone-600 text-sm sm:text-base leading-relaxed mb-6">
            Każda wielka podróż zaczyna się od pierwszego kroku, a każdy kurs od pierwszego kliknięcia.
            Zajrzyj do katalogu i wybierz coś dla siebie.
          </p>
          <ButtonLink href="/kursy">
            <span>Przeglądaj kursy</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
