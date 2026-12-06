'use client';

import { Search } from 'lucide-react';
import type { Course } from '../data/courses';

export const ALL_CATEGORIES = 'WSZYSTKIE';

/** Wspólna logika dopasowania kursu do wyszukiwanej frazy i kategorii. */
export function matchesCourse(course: Course, query: string, category: string) {
  const q = query.trim().toLowerCase();
  const matchesCategory = category === ALL_CATEGORIES || course.category === category;
  const matchesQuery =
    q === '' ||
    course.title.toLowerCase().includes(q) ||
    course.description.toLowerCase().includes(q) ||
    course.category.toLowerCase().includes(q);
  return matchesCategory && matchesQuery;
}

interface CourseFiltersProps {
  searchId: string;
  searchLabel: string;
  placeholder: string;
  query: string;
  onQueryChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  categories: string[];
  resultsLabel: string;
}

const chipBase =
  'px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50';

/** Wyszukiwarka + chipy kategorii używane w katalogu kursów i w „Moich kursach”. */
export default function CourseFilters({
  searchId,
  searchLabel,
  placeholder,
  query,
  onQueryChange,
  category,
  onCategoryChange,
  categories,
  resultsLabel,
}: CourseFiltersProps) {
  return (
    <div className="flex flex-col gap-4 mb-6">
      <div className="relative w-full md:max-w-md">
        <label htmlFor={searchId} className="sr-only">
          {searchLabel}
        </label>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4" aria-hidden="true" />
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-4 py-2.5 bg-stone-100 border border-stone-300 rounded-full text-sm text-stone-800 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all"
        />
      </div>

      <div role="group" aria-label="Filtruj według kategorii" className="flex flex-wrap gap-2">
        {[ALL_CATEGORIES, ...categories].map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => onCategoryChange(cat)}
              className={`${chipBase} ${
                active
                  ? 'bg-red-600 border-red-600 text-white shadow-sm'
                  : 'bg-[#f9f8f3] border-stone-300 text-stone-700 hover:border-red-600 hover:text-red-600'
              }`}
            >
              {cat === ALL_CATEGORIES ? 'Wszystkie' : cat.charAt(0) + cat.slice(1).toLowerCase()}
            </button>
          );
        })}
      </div>

      <p className="text-sm font-bold text-stone-600" role="status" aria-live="polite">
        {resultsLabel}
      </p>
    </div>
  );
}