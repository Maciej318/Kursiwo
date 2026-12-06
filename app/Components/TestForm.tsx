'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { Award, CircleCheck, Info, RotateCcw, CircleX } from 'lucide-react';
import { submitModuleTest, type SubmitTestResult } from '../kursy/[id]/actions';
import type { TestData } from '../data/queries';

interface TestFormProps {
  courseId: number;
  test: TestData;
  /** Autor kursu ogląda test w trybie podglądu – bez wysyłania wyników. */
  preview?: boolean;
  /** Numer certyfikatu, jeśli uczeń już go ma. */
  certificateNumber?: string | null;
}

/** Test modułu: pytania jednokrotnego wyboru, ocena po stronie bazy danych. */
export default function TestForm({ courseId, test, preview = false, certificateNumber }: TestFormProps) {
  const topRef = useRef<HTMLDivElement>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<SubmitTestResult | null>(null);
  const [pending, startTransition] = useTransition();

  const answeredCount = test.pytania.filter((q) => answers[q.id] !== undefined).length;
  const answeredAll = answeredCount === test.pytania.length;

  function submit() {
    startTransition(async () => {
      // Bez router.refresh(): akcja serwerowa sama odświeża potrzebne strony (revalidatePath),
      // więc wynik pokazujemy od razu po odpowiedzi z bazy.
      const res = await submitModuleTest(courseId, test.id, answers);
      setResult(res);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if (result?.ok) {
    return (
      <div ref={topRef} className="scroll-mt-6 rounded-2xl border border-stone-200/60 bg-[#f9f8f3] p-6 sm:p-8 text-center shadow-sm" role="status">
        {result.passed ? (
          <CircleCheck className="mx-auto h-12 w-12 text-green-600" aria-hidden="true" />
        ) : (
          <CircleX className="mx-auto h-12 w-12 text-red-600" aria-hidden="true" />
        )}
        <h2 className="mt-3 text-2xl font-black text-stone-900">{result.passed ? 'Test zaliczony!' : 'Test niezaliczony'}</h2>
        <p className="mt-1 text-stone-700">
          Wynik: <strong>{result.score}%</strong> ({result.correct} z {result.total} poprawnych). Próg zaliczenia:{' '}
          {result.threshold}%.
        </p>

        {result.courseCompleted && (
          <p className="mt-4 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm font-bold text-green-800">
            Gratulacje! Ukończyłeś cały kurs – Twój certyfikat jest gotowy.
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {!result.passed && (
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setResult(null);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-red-700 active:scale-95 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Spróbuj ponownie
            </button>
          )}
          <Link
            href={`/kursy/${courseId}`}
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-2.5 text-sm font-bold text-stone-800 hover:border-red-600 hover:text-red-600 transition-colors"
          >
            Wróć do kursu
          </Link>
          {result.courseCompleted && (
            <Link
              href="/moje-kursy"
              className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-stone-700 transition-colors"
            >
              <Award className="h-4 w-4" aria-hidden="true" />
              Odbierz certyfikat
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-6 space-y-6">
      <p className="text-center text-sm sm:text-base text-stone-700">
        Aby zaliczyć moduł, zdobądź co najmniej <strong>{test.prog}%</strong> poprawnych odpowiedzi. Test możesz powtarzać
        dowolną liczbę razy.
      </p>

      {preview && (
        <p className="flex items-start gap-2 rounded-xl border border-stone-300 bg-stone-100 px-4 py-3 text-sm text-stone-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Podgląd dla autora kursu – wyniki nie są zapisywane.
        </p>
      )}

      <ol className="space-y-5">
        {test.pytania.map((q, qi) => (
          <li key={q.id}>
            <fieldset className="rounded-2xl border border-stone-200/60 bg-[#f9f8f3] p-5 sm:p-6 shadow-sm">
              <legend className="px-1 text-base font-extrabold text-stone-900">
                {qi + 1}. {q.tresc}
              </legend>
              <div className="mt-2 space-y-2">
                {q.odpowiedzi.map((a) => {
                  const checked = answers[q.id] === a.id;
                  return (
                    <label key={a.id} className="relative block cursor-pointer select-none touch-manipulation">
                      <input
                        type="radio"
                        name={`pytanie-${q.id}`}
                        value={a.id}
                        checked={checked}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: a.id }))}
                        className="peer sr-only"
                      />
                      <span
                        className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-sm text-stone-800 transition-colors duration-75 peer-focus-visible:ring-2 peer-focus-visible:ring-red-500/50 active:scale-[0.99] ${
                          checked ? 'border-red-600 bg-red-50' : 'border-stone-300 bg-white hover:border-stone-400'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            checked ? 'border-red-600' : 'border-stone-400'
                          }`}
                        >
                          {checked && <span className="h-2.5 w-2.5 rounded-full bg-red-600" />}
                        </span>
                        {a.tresc}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      <div role="alert" aria-live="assertive">
        {result && !result.ok && (
          <p className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{result.error}</span>
          </p>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <button
          type="button"
          disabled={preview || !answeredAll || pending}
          onClick={submit}
          className="inline-flex items-center justify-center rounded-full bg-red-600 px-8 py-3 text-base font-semibold text-white shadow-md hover:bg-red-700 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
        >
          {pending ? 'Sprawdzanie…' : 'Sprawdź odpowiedzi'}
        </button>
        {!preview && (
          <span className={`text-sm font-semibold ${answeredAll ? 'text-green-700' : 'text-stone-600'}`}>
            Odpowiedziano: {answeredCount} z {test.pytania.length}
          </span>
        )}
        {certificateNumber && (
          <Link href={`/certyfikat/${certificateNumber}`} className="text-sm font-bold text-stone-800 hover:text-red-600">
            Zobacz swój certyfikat
          </Link>
        )}
      </div>
    </div>
  );
}