'use client';

import { useMemo, useState } from 'react';
import { Award, Play, SearchX } from 'lucide-react';
import Link from 'next/link';
import type { EnrolledCourse } from '../data/courses';
import CourseCard from './CourseCard';
import CourseFilters, { ALL_CATEGORIES, matchesCourse } from './CourseFilters';

const sizes = '(min-width: 1280px) 30vw, (min-width: 768px) 40vw, (min-width: 640px) 50vw, 100vw';

/**
 * Widok zapisanych kursów użytkownika z wyszukiwarką i filtrem kategorii.
 * Dane (zapisy i postęp) przychodzą z bazy przez props.
 */
export default function MyCoursesList({ items }: { items: EnrolledCourse[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);

  const categories = useMemo(
    () => Array.from(new Set(items.map((item) => item.course.category))),
    [items],
  );

  const filtered = useMemo(
    () => items.filter((item) => matchesCourse(item.course, query, category)),
    [items, query, category],
  );

  return (
    <section className="mx-4 sm:mx-8 my-6 sm:my-8" aria-label="Twoje kursy">
      <CourseFilters
        searchId="my-courses-search"
        searchLabel="Szukaj wśród swoich kursów"
        placeholder="Szukaj wśród swoich kursów..."
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        categories={categories}
        resultsLabel={
          filtered.length === 0
            ? 'Brak wyników'
            : `Wyświetlane kursy: ${filtered.length} z ${items.length}`
        }
      />

      {filtered.length > 0 ? (
        <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map(({ course, progress, completedSteps, totalSteps, completed, certificateNumber, continueHref }) => (
            <li key={course.id}>
              <CourseCard course={course} sizes={sizes}>
                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-700 mb-1.5">
                    <span>
                      {completed ? 'Ukończony' : `${completedSteps} z ${totalSteps} kroków`}
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`Postęp w kursie ${course.title}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="h-2 w-full rounded-full bg-stone-200 overflow-hidden"
                  >
                    <div className="h-full rounded-full bg-red-600" style={{ width: `${progress}%` }} />
                  </div>

                  {completed && certificateNumber ? (
                    <Link
                      href={`/certyfikat/${certificateNumber}`}
                      className="relative z-10 mt-4 w-full inline-flex items-center justify-center space-x-2 bg-stone-900 hover:bg-stone-700 text-white text-sm font-semibold px-5 py-2.5 rounded-full transition-all shadow-sm hover:shadow-md active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
                    >
                      <Award className="w-4 h-4" aria-hidden="true" />
                      <span>Zobacz certyfikat</span>
                    </Link>
                  ) : (
                    <Link
                      href={continueHref}
                      className="relative z-10 mt-4 w-full inline-flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-5 py-2.5 rounded-full transition-all shadow-sm hover:shadow-md active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
                    >
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>{completedSteps === 0 ? 'Zacznij naukę' : 'Kontynuuj naukę'}</span>
                    </Link>
                  )}
                </div>
              </CourseCard>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center text-center bg-[#f9f8f3] border border-stone-200/60 rounded-2xl px-6 py-12">
          <SearchX className="w-10 h-10 text-stone-500 mb-3" aria-hidden="true" />
          <p className="font-extrabold text-stone-900 text-lg mb-1">Żaden z Twoich kursów nie pasuje</p>
          <p className="text-stone-600 text-sm mb-5 max-w-sm">
            Spróbuj innego słowa albo wyczyść filtry, aby zobaczyć wszystkie swoje kursy.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory(ALL_CATEGORIES);
            }}
            className="px-5 py-2.5 rounded-full text-sm font-bold bg-red-600 hover:bg-red-700 text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
          >
            Wyczyść filtry
          </button>
        </div>
      )}
    </section>
  );
}