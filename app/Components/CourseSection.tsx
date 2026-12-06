import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Course } from '../data/courses';
import CourseCard from './CourseCard';
import PaintStroke from './PaintStroke';

export default function CourseSection({ courses }: { courses: Course[] }) {
  return (
    <section className="mx-4 sm:mx-8 my-6 sm:my-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-5 sm:mb-6">
        <div className="flex items-center space-x-2">
          <PaintStroke />
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">Najnowsze kursy</h2>
        </div>

        <Link
          href="/kursy"
          className="self-end sm:self-auto text-sm sm:text-base font-bold text-stone-700 hover:text-red-600 flex items-center space-x-1.5 transition-colors"
        >
          <span className="sm:hidden">Wszystkie kursy</span>
          <span className="hidden sm:inline">Zobacz wszystkie kursy</span>
          <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
        </Link>
      </div>

      {courses.length > 0 ? (
        // telefon: karuzela przewijana palcem w bok; od sm: zwykła siatka
        <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id} className="w-[82%] shrink-0 snap-start sm:w-auto">
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-stone-200/60 bg-[#f9f8f3] px-6 py-10 text-center text-stone-600">
          Na razie nie ma tu żadnych kursów. Wróć wkrótce – nauczyciele właśnie je przygotowują.
        </p>
      )}
    </section>
  );
}
