'use client';

import { useMemo, useState } from 'react';
import { SearchX } from 'lucide-react';
import type { Course } from '../data/courses';
import CourseCard from './CourseCard';
import CourseFilters, { ALL_CATEGORIES, matchesCourse } from './CourseFilters';

const catalogSizes = '(min-width: 1280px) 30vw, (min-width: 768px) 40vw, (min-width: 640px) 50vw, 100vw';

/**
 * Katalog kursów z wyszukiwarką i filtrem kategorii.
 * Dostaje kursy pobrane z bazy (Supabase) przez props, a kategorie wylicza z nich samych,
 * dzięki czemu na liście nie ma pustych kategorii.
 */
export default function CourseCatalog({
  courses,
  initialQuery = '',
}: {
  courses: Course[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);

  const courseCategories = useMemo(
    () => Array.from(new Set(courses.map((c) => c.category))).sort((a, b) => a.localeCompare(b, 'pl')),
    [courses],
  );

  const filtered = useMemo(
    () => courses.filter((course) => matchesCourse(course, query, category)),
    [courses, query, category],
  );

  return (
    <section className="mx-4 sm:mx-8 my-6 sm:my-8" aria-label="Katalog kursów">
      <CourseFilters
        searchId="catalog-search"
        searchLabel="Szukaj w katalogu kursów"
        placeholder="Szukaj w katalogu..."
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        categories={courseCategories}
        resultsLabel={
          filtered.length === 0
            ? 'Brak wyników'
            : `Wyświetlane kursy: ${filtered.length} z ${courses.length}`
        }
      />

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} sizes={catalogSizes} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center text-center bg-[#f9f8f3] border border-stone-200/60 rounded-2xl px-6 py-12">
          <SearchX className="w-10 h-10 text-stone-500 mb-3" aria-hidden="true" />
          <p className="font-extrabold text-stone-900 text-lg mb-1">Tego kursu jeszcze nie ma w dojo</p>
          <p className="text-stone-600 text-sm mb-5 max-w-sm">
            Spróbuj innego słowa albo wyczyść filtry, aby zobaczyć wszystkie kursy.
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