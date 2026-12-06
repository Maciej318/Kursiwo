'use client';

import { useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DEFAULT_PASS_THRESHOLD, MAX_ANSWERS, MIN_ANSWERS } from '../data/constants';

/* Szkic testu w formularzu kursu (klucze `key` – stabilne renderowanie przy usuwaniu). */
export interface DraftAnswer {
  key: number;
  tresc: string;
}
export interface DraftQuestion {
  key: number;
  tresc: string;
  odpowiedzi: DraftAnswer[];
  /** Indeks poprawnej odpowiedzi. */
  poprawna: number;
}
export interface DraftTest {
  prog: string;
  pytania: DraftQuestion[];
}

const inputClass =
  'w-full px-3.5 py-2.5 bg-stone-100 border border-stone-300 rounded-xl text-sm text-stone-900 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all';
const ghostBtn =
  'inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-700 hover:border-red-600 hover:text-red-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50';

export function newDraftQuestion(nextKey: () => number): DraftQuestion {
  return {
    key: nextKey(),
    tresc: '',
    poprawna: 0,
    odpowiedzi: [
      { key: nextKey(), tresc: '' },
      { key: nextKey(), tresc: '' },
    ],
  };
}

export function newDraftTest(nextKey: () => number): DraftTest {
  return { prog: String(DEFAULT_PASS_THRESHOLD), pytania: [newDraftQuestion(nextKey)] };
}

interface TestEditorProps {
  label: string;
  test: DraftTest | null;
  onChange: (test: DraftTest | null) => void;
  nextKey: () => number;
}

/** Edytor testu końcowego modułu: pytania jednokrotnego wyboru z progiem zaliczenia. */
export default function TestEditor({ label, test, onChange, nextKey }: TestEditorProps) {
  const uid = useId();

  if (!test) {
    return (
      <div className="rounded-xl border border-dashed border-stone-400 bg-white/50 p-4">
        <p className="text-sm text-stone-700">
          Ten moduł nie ma testu. Uczeń zdobędzie certyfikat po zaliczeniu testów wszystkich modułów.
        </p>
        <button type="button" onClick={() => onChange(newDraftTest(nextKey))} className={`${ghostBtn} mt-3`}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Dodaj test końcowy modułu
        </button>
      </div>
    );
  }

  const setQuestion = (qi: number, fn: (q: DraftQuestion) => DraftQuestion) =>
    onChange({ ...test, pytania: test.pytania.map((q, i) => (i === qi ? fn(q) : q)) });

  return (
    <div className="rounded-xl border border-stone-300 bg-white/70 p-4 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h4 className="text-sm font-extrabold uppercase tracking-wider text-stone-800">Test końcowy – {label}</h4>
          <p className="text-xs text-stone-600">Pytania jednokrotnego wyboru. Uczeń rozwiązuje test po ukończeniu lekcji modułu.</p>
        </div>
        <div className="w-36">
          <label htmlFor={`${uid}-prog`} className="block text-xs font-bold text-stone-800 mb-1">
            Próg zaliczenia (%)
          </label>
          <input
            id={`${uid}-prog`}
            type="number"
            min={1}
            max={100}
            value={test.prog}
            onChange={(e) => onChange({ ...test, prog: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <ol className="space-y-4">
        {test.pytania.map((q, qi) => (
          <li key={q.key} className="rounded-lg border border-stone-200 bg-[#f9f8f3] p-3.5 space-y-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor={`${uid}-q${q.key}`} className="block text-sm font-bold text-stone-800 mb-1.5">
                  Pytanie {qi + 1}
                </label>
                <input
                  id={`${uid}-q${q.key}`}
                  value={q.tresc}
                  onChange={(e) => setQuestion(qi, (x) => ({ ...x, tresc: e.target.value }))}
                  placeholder="Treść pytania"
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...test, pytania: test.pytania.filter((_, i) => i !== qi) })}
                aria-label={`Usuń pytanie ${qi + 1}`}
                className="mb-0.5 rounded-full p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <fieldset>
              <legend className="mb-1.5 text-xs font-bold text-stone-700">Odpowiedzi – zaznacz poprawną</legend>
              <div className="space-y-2">
                {q.odpowiedzi.map((a, ai) => (
                  <div key={a.key} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`${uid}-correct-${q.key}`}
                      checked={q.poprawna === ai}
                      onChange={() => setQuestion(qi, (x) => ({ ...x, poprawna: ai }))}
                      aria-label={`Odpowiedź ${ai + 1} jest poprawna`}
                      className="h-4 w-4 shrink-0 accent-red-600"
                    />
                    <input
                      aria-label={`Odpowiedź ${ai + 1} do pytania ${qi + 1}`}
                      value={a.tresc}
                      onChange={(e) =>
                        setQuestion(qi, (x) => ({
                          ...x,
                          odpowiedzi: x.odpowiedzi.map((o, i) => (i === ai ? { ...o, tresc: e.target.value } : o)),
                        }))
                      }
                      placeholder={`Odpowiedź ${ai + 1}`}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      disabled={q.odpowiedzi.length <= MIN_ANSWERS}
                      onClick={() =>
                        setQuestion(qi, (x) => ({
                          ...x,
                          odpowiedzi: x.odpowiedzi.filter((_, i) => i !== ai),
                          // przesuwamy wskaźnik poprawnej odpowiedzi po usunięciu elementu
                          poprawna: x.poprawna === ai ? 0 : x.poprawna > ai ? x.poprawna - 1 : x.poprawna,
                        }))
                      }
                      aria-label={`Usuń odpowiedź ${ai + 1}`}
                      className="rounded-full p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-stone-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
              {q.odpowiedzi.length < MAX_ANSWERS && (
                <button
                  type="button"
                  onClick={() =>
                    setQuestion(qi, (x) => ({ ...x, odpowiedzi: [...x.odpowiedzi, { key: nextKey(), tresc: '' }] }))
                  }
                  className={`${ghostBtn} mt-2`}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Dodaj odpowiedź
                </button>
              )}
            </fieldset>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange({ ...test, pytania: [...test.pytania, newDraftQuestion(nextKey)] })}
          className={ghostBtn}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Dodaj pytanie
        </button>
        <button type="button" onClick={() => onChange(null)} className={`${ghostBtn} hover:!bg-red-50`}>
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Usuń test z modułu
        </button>
      </div>
    </div>
  );
}
