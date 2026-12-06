'use client';

import { useId, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Save } from 'lucide-react';
import { validateCourseDetails, type CourseDetailsInput } from '../data/courseInput';
import type { Category, CourseEditData } from '../data/queries';
import { updateCourse } from '../panel-nauczyciela/actions';
import FileUpload from './FileUpload';

const inputClass =
  'w-full px-3.5 py-2.5 bg-stone-100 border border-stone-300 rounded-xl text-sm text-stone-900 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all';
const labelClass = 'block text-sm font-bold text-stone-800 mb-1.5';

interface CourseEditFormProps {
  course: CourseEditData;
  categories: Category[];
  userId: string;
}

/** Edycja podstawowych danych istniejącego kursu (tytuł, opis, kategoria, miniaturka). */
export default function CourseEditForm({ course, categories, userId }: CourseEditFormProps) {
  const router = useRouter();
  const uid = useId();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [tytul, setTytul] = useState(course.tytul);
  const [opis, setOpis] = useState(course.opis);
  const [kategoriaId, setKategoriaId] = useState(course.kategoriaId === null ? '' : String(course.kategoriaId));
  const [miniaturkaUrl, setMiniaturkaUrl] = useState(course.miniaturkaUrl);

  const touch = () => setSaved(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    const input: CourseDetailsInput = {
      tytul,
      opis,
      kategoriaId: kategoriaId ? Number(kategoriaId) : null,
      miniaturkaUrl,
    };
    const problem = validateCourseDetails(input);
    if (problem) {
      setError(problem);
      return;
    }

    startTransition(async () => {
      const result = await updateCourse(course.id, input);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-stone-200/60 bg-[#f9f8f3] p-5 shadow-sm sm:p-8"
    >
      <div>
        <label htmlFor={`${uid}-tytul`} className={labelClass}>
          Tytuł kursu
        </label>
        <input
          id={`${uid}-tytul`}
          value={tytul}
          onChange={(e) => {
            setTytul(e.target.value);
            touch();
          }}
          maxLength={120}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor={`${uid}-opis`} className={labelClass}>
          Opis
        </label>
        <textarea
          id={`${uid}-opis`}
          value={opis}
          onChange={(e) => {
            setOpis(e.target.value);
            touch();
          }}
          rows={5}
          maxLength={2000}
          placeholder="Czego nauczą się uczniowie? Dla kogo jest ten kurs?"
          className={inputClass}
        />
      </div>

      <div className="grid items-start gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-kat`} className={labelClass}>
            Kategoria
          </label>
          <select
            id={`${uid}-kat`}
            value={kategoriaId}
            onChange={(e) => {
              setKategoriaId(e.target.value);
              touch();
            }}
            className={inputClass}
          >
            <option value="">Bez kategorii</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nazwa}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className={labelClass}>Miniaturka kursu</span>
          <FileUpload
            kind="image"
            userId={userId}
            folder="miniaturki"
            value={miniaturkaUrl}
            onChange={(url) => {
              setMiniaturkaUrl(url);
              touch();
            }}
            ariaLabel="Link do miniaturki"
          />
          {miniaturkaUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={miniaturkaUrl}
              alt="Podgląd miniaturki"
              className="mt-3 aspect-video w-full max-w-xs rounded-xl object-cover ring-1 ring-stone-300"
            />
          )}
        </div>
      </div>

      <div role="status" aria-live="polite">
        {error && (
          <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</p>
        )}
        {saved && (
          <p className="flex items-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            Zmiany zostały zapisane.
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-3 text-base font-semibold text-white shadow-md transition-all hover:bg-red-700 hover:shadow-lg active:scale-95 disabled:cursor-wait disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
      >
        <Save className="h-5 w-5" aria-hidden="true" />
        {pending ? 'Zapisywanie…' : 'Zapisz zmiany'}
      </button>
    </form>
  );
}
