'use client';

import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { Category } from '../data/queries';
import CourseForm from './CourseForm';

/** Przycisk „Stwórz kurs”, który po kliknięciu rozwija formularz tworzenia kursu. */
export default function CreateCourseSection({ categories, userId }: { categories: Category[]; userId: string }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setNotice(null);
        }}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-3 text-base font-semibold text-white shadow-md transition-all hover:bg-red-700 hover:shadow-lg active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Plus className="h-5 w-5" aria-hidden="true" />}
        {open ? 'Zamknij formularz' : 'Stwórz kurs'}
      </button>

      <div role="status" aria-live="polite">
        {notice && (
          <p className="mt-4 flex items-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            {notice}
          </p>
        )}
      </div>

      {open && (
        <CourseForm
          categories={categories}
          userId={userId}
          onCancel={() => setOpen(false)}
          onCreated={(message) => {
            setOpen(false);
            setNotice(message);
          }}
        />
      )}
    </div>
  );
}
