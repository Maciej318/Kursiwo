'use client';

import { useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, ChevronUp, Info, Plus, Trash2 } from 'lucide-react';
import { CONTENT_TYPES, type ContentType } from '../data/constants';
import { validateCourseInput, type CourseInput } from '../data/courseInput';
import type { Category } from '../data/queries';
import { createCourse, saveCourseEdits } from '../panel-nauczyciela/actions';
import FileUpload, { type UploadKind } from './FileUpload';
import TestEditor, { type DraftTest } from './TestEditor';

/* ---------- stan formularza (klucze `key` zapewniają stabilne renderowanie przy zmianie kolejności) ---------- */
interface DraftContent {
  key: number;
  typ: ContentType;
  tresc: string;
  url: string;
}
interface DraftLesson {
  key: number;
  /** Id zapisanej lekcji (tryb edycji). */
  id?: number;
  tytul: string;
  tresci: DraftContent[];
}
interface DraftModule {
  key: number;
  /** Id zapisanego modułu (tryb edycji). */
  id?: number;
  tytul: string;
  lekcje: DraftLesson[];
  test: DraftTest | null;
}

const UPLOAD_KIND: Record<ContentType, UploadKind | null> = {
  tekst: null,
  wideo: 'video',
  obraz: 'image',
  plik: 'file',
  link: null,
};

function move<T>(arr: T[], index: number, dir: -1 | 1): T[] {
  const target = index + dir;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}
function removeAt<T>(arr: T[], index: number): T[] {
  return arr.filter((_, i) => i !== index);
}
function replaceAt<T>(arr: T[], index: number, fn: (item: T) => T): T[] {
  return arr.map((item, i) => (i === index ? fn(item) : item));
}

/** Zamienia zapisany kurs na szkic formularza (z unikalnymi kluczami). Zwraca też ostatni użyty klucz. */
function draftFromInput(initial: CourseInput | undefined): { modules: DraftModule[]; lastKey: number } {
  if (!initial) {
    return { modules: [{ key: 0, tytul: '', lekcje: [{ key: 0, tytul: '', tresci: [] }], test: null }], lastKey: 0 };
  }
  let k = 0;
  const key = () => ++k;
  const modules = initial.moduly.map((m) => ({
    key: key(),
    id: m.id,
    tytul: m.tytul,
    lekcje: m.lekcje.map((l) => ({
      key: key(),
      id: l.id,
      tytul: l.tytul,
      tresci: l.tresci.map((c) => ({ key: key(), typ: c.typ, tresc: c.tresc ?? '', url: c.url ?? '' })),
    })),
    test: m.test
      ? {
          prog: String(m.test.prog),
          pytania: m.test.pytania.map((q) => ({
            key: key(),
            tresc: q.tresc,
            poprawna: Math.max(0, q.odpowiedzi.findIndex((a) => a.poprawna)),
            odpowiedzi: q.odpowiedzi.map((a) => ({ key: key(), tresc: a.tresc })),
          })),
        }
      : null,
  }));
  return { modules, lastKey: k };
}

const inputClass =
  'w-full px-3.5 py-2.5 bg-stone-100 border border-stone-300 rounded-xl text-sm text-stone-900 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all';
const labelClass = 'block text-sm font-bold text-stone-800 mb-1.5';
const ghostBtn =
  'inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-700 hover:border-red-600 hover:text-red-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50';

function RowControls({
  label,
  onUp,
  onDown,
  onRemove,
}: {
  label: string;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}) {
  const btn =
    'rounded-full p-1.5 text-stone-500 hover:bg-stone-200 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50';
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" onClick={onUp} aria-label={`${label}: przesuń w górę`} className={btn}>
        <ChevronUp className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" onClick={onDown} aria-label={`${label}: przesuń w dół`} className={btn}>
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`${label}: usuń`}
        className={`${btn} hover:!bg-red-50 hover:!text-red-600`}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-lg font-black tracking-tight text-stone-900">{title}</h3>
        {hint && <p className="text-sm text-stone-600">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

interface CourseFormProps {
  categories: Category[];
  /** Id nauczyciela – folder w Supabase Storage, do którego wysyłane są pliki. */
  userId: string;
  onCancel?: () => void;
  onCreated?: (message: string) => void;
  /** Tryb edycji: id kursu i jego obecna zawartość (z id modułów i lekcji). */
  courseId?: number;
  initial?: CourseInput;
}

const REMOVE_SAVED_WARNING =
  'Usunąć? Ta część jest już zapisana w kursie – po zapisaniu zmian zniknie też postęp uczniów w usuwanych lekcjach.';

/**
 * Formularz tworzenia kursu zgodny ze schematem bazy:
 * kurs → moduły → lekcje → treści lekcji (tekst / wideo / obraz / plik / link).
 */
export default function CourseForm({ categories, userId, onCancel, onCreated, courseId, initial }: CourseFormProps) {
  const isEdit = courseId !== undefined;
  const router = useRouter();
  const uid = useId();
  const [initialDraft] = useState(() => draftFromInput(initial));
  const keyCounter = useRef(initialDraft.lastKey);
  const nextKey = () => ++keyCounter.current;

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [tytul, setTytul] = useState(initial?.tytul ?? '');
  const [opis, setOpis] = useState(initial?.opis ?? '');
  const [kategoriaId, setKategoriaId] = useState<string>(
    initial?.kategoriaId != null ? String(initial.kategoriaId) : '',
  );
  const [miniaturkaUrl, setMiniaturkaUrl] = useState(initial?.miniaturkaUrl ?? '');
  const [ukryty, setUkryty] = useState(initial?.ukryty ?? true);
  const [moduly, setModuly] = useState<DraftModule[]>(initialDraft.modules);

  /* ---------- operacje na zagnieżdżonej strukturze ---------- */
  const setModule = (mi: number, fn: (m: DraftModule) => DraftModule) =>
    setModuly((ms) => replaceAt(ms, mi, fn));
  const setLesson = (mi: number, li: number, fn: (l: DraftLesson) => DraftLesson) =>
    setModule(mi, (m) => ({ ...m, lekcje: replaceAt(m.lekcje, li, fn) }));
  const setContent = (mi: number, li: number, ci: number, fn: (c: DraftContent) => DraftContent) =>
    setLesson(mi, li, (l) => ({ ...l, tresci: replaceAt(l.tresci, ci, fn) }));

  const newLesson = (): DraftLesson => ({ key: nextKey(), tytul: '', tresci: [] });
  const newModule = (): DraftModule => ({ key: nextKey(), tytul: '', lekcje: [newLesson()], test: null });
  const newContent = (): DraftContent => ({ key: nextKey(), typ: 'tekst', tresc: '', url: '' });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    setSaved(false);
    const input: CourseInput = {
      tytul,
      opis,
      kategoriaId: kategoriaId ? Number(kategoriaId) : null,
      miniaturkaUrl,
      ukryty,
      moduly: moduly.map((m) => ({
        id: m.id,
        tytul: m.tytul,
        lekcje: m.lekcje.map((l) => ({
          id: l.id,
          tytul: l.tytul,
          tresci: l.tresci.map(({ typ, tresc, url }) => ({ typ, tresc, url })),
        })),
        test: m.test
          ? {
              prog: Number(m.test.prog),
              pytania: m.test.pytania.map((q) => ({
                tresc: q.tresc,
                odpowiedzi: q.odpowiedzi.map((a, ai) => ({ tresc: a.tresc, poprawna: ai === q.poprawna })),
              })),
            }
          : null,
      })),
    };

    const problem = validateCourseInput(input);
    if (problem) {
      setError(problem);
      return;
    }

    startTransition(async () => {
      if (courseId !== undefined) {
        const result = await saveCourseEdits(courseId, input);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setSaved(true);
        router.refresh();
        return;
      }

      const result = await createCourse(input);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onCreated?.(
        ukryty
          ? 'Kurs został zapisany jako ukryty. Opublikuj go na liście poniżej, gdy będzie gotowy.'
          : 'Kurs został opublikowany i jest już widoczny w katalogu!',
      );
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-5 space-y-8 rounded-2xl border border-stone-200/60 bg-[#f9f8f3] p-5 shadow-sm sm:p-8"
    >
      {/* ---------- dane kursu ---------- */}
      <Section title="Podstawowe informacje">
        <div>
          <label htmlFor={`${uid}-tytul`} className={labelClass}>
            Tytuł kursu
          </label>
          <input
            id={`${uid}-tytul`}
            value={tytul}
            onChange={(e) => setTytul(e.target.value)}
            maxLength={120}
            placeholder="np. Podstawy Pythona"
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
            onChange={(e) => setOpis(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="Czego nauczą się uczniowie? Dla kogo jest ten kurs?"
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 items-start">
          <div>
            <label htmlFor={`${uid}-kat`} className={labelClass}>
              Kategoria
            </label>
            <select
              id={`${uid}-kat`}
              value={kategoriaId}
              onChange={(e) => setKategoriaId(e.target.value)}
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
              onChange={setMiniaturkaUrl}
              ariaLabel="Link do miniaturki"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-300 bg-stone-100 p-3.5">
          <input
            type="checkbox"
            checked={ukryty}
            onChange={(e) => setUkryty(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-red-600"
          />
          <span className="text-sm">
            <span className="block font-bold text-stone-900">{isEdit ? 'Kurs ukryty (szkic)' : 'Zapisz jako ukryty (szkic)'}</span>
            <span className="text-stone-600">
              Ukryty kurs widzisz tylko Ty. Odznacz, aby od razu opublikować go w katalogu.
            </span>
          </span>
        </label>
      </Section>

      {/* ---------- moduły ---------- */}
      <Section
        title="Program kursu"
        hint="Kurs dzieli się na moduły (podtematy), a każdy moduł na lekcje. W lekcji dodajesz treści: tekst, zdjęcia, filmy, pliki lub linki. Każdy moduł kończy się testem – po jego zaliczeniu (we wszystkich modułach) uczeń dostaje certyfikat."
      >
        <div className="space-y-5">
          {moduly.map((modul, mi) => (
            <fieldset key={modul.key} className="rounded-2xl border border-stone-300 bg-white/60 p-4 sm:p-5">
              <legend className="px-2 text-sm font-extrabold uppercase tracking-wider text-red-600">
                Moduł {mi + 1}
              </legend>

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label htmlFor={`${uid}-m${modul.key}`} className={labelClass}>
                    Tytuł modułu
                  </label>
                  <input
                    id={`${uid}-m${modul.key}`}
                    value={modul.tytul}
                    onChange={(e) => setModule(mi, (m) => ({ ...m, tytul: e.target.value }))}
                    placeholder="np. Zmienne i typy danych"
                    className={inputClass}
                  />
                </div>
                <RowControls
                  label={`Moduł ${mi + 1}`}
                  onUp={() => setModuly((ms) => move(ms, mi, -1))}
                  onDown={() => setModuly((ms) => move(ms, mi, 1))}
                  onRemove={() => {
                    if (modul.id && !window.confirm(REMOVE_SAVED_WARNING)) return;
                    setModuly((ms) => removeAt(ms, mi));
                  }}
                />
              </div>

              {/* ---------- lekcje ---------- */}
              <div className="mt-4 space-y-4">
                {modul.lekcje.map((lekcja, li) => (
                  <div key={lekcja.key} className="rounded-xl border border-stone-200 bg-[#f9f8f3] p-3.5 sm:p-4">
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label htmlFor={`${uid}-l${lekcja.key}`} className={labelClass}>
                          Lekcja {mi + 1}.{li + 1}
                        </label>
                        <input
                          id={`${uid}-l${lekcja.key}`}
                          value={lekcja.tytul}
                          onChange={(e) => setLesson(mi, li, (l) => ({ ...l, tytul: e.target.value }))}
                          placeholder="Tytuł lekcji"
                          className={inputClass}
                        />
                      </div>
                      <RowControls
                        label={`Lekcja ${mi + 1}.${li + 1}`}
                        onUp={() => setModule(mi, (m) => ({ ...m, lekcje: move(m.lekcje, li, -1) }))}
                        onDown={() => setModule(mi, (m) => ({ ...m, lekcje: move(m.lekcje, li, 1) }))}
                        onRemove={() => {
                          if (lekcja.id && !window.confirm(REMOVE_SAVED_WARNING)) return;
                          setModule(mi, (m) => ({ ...m, lekcje: removeAt(m.lekcje, li) }));
                        }}
                      />
                    </div>

                    {/* ---------- treści ---------- */}
                    <div className="mt-3 space-y-3">
                      {lekcja.tresci.map((tresc, ci) => (
                        <div key={tresc.key} className="rounded-lg border border-stone-200 bg-white p-3">
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Typ treści ${ci + 1} w lekcji ${mi + 1}.${li + 1}`}
                              value={tresc.typ}
                              onChange={(e) =>
                                setContent(mi, li, ci, (c) => ({ ...c, typ: e.target.value as ContentType }))
                              }
                              className={`${inputClass} !py-2`}
                            >
                              {CONTENT_TYPES.map((t) => (
                                <option key={t.value} value={t.value}>
                                  {t.label}
                                </option>
                              ))}
                            </select>
                            <RowControls
                              label={`Treść ${ci + 1}`}
                              onUp={() => setLesson(mi, li, (l) => ({ ...l, tresci: move(l.tresci, ci, -1) }))}
                              onDown={() => setLesson(mi, li, (l) => ({ ...l, tresci: move(l.tresci, ci, 1) }))}
                              onRemove={() => setLesson(mi, li, (l) => ({ ...l, tresci: removeAt(l.tresci, ci) }))}
                            />
                          </div>

                          {tresc.typ === 'tekst' ? (
                            <textarea
                              aria-label={`Tekst lekcji ${mi + 1}.${li + 1}`}
                              value={tresc.tresc}
                              onChange={(e) => setContent(mi, li, ci, (c) => ({ ...c, tresc: e.target.value }))}
                              rows={4}
                              placeholder="Treść lekcji…"
                              className={`${inputClass} mt-2`}
                            />
                          ) : (
                            <div className="mt-2">
                              <FileUpload
                                kind={UPLOAD_KIND[tresc.typ] ?? 'file'}
                                allowUpload={UPLOAD_KIND[tresc.typ] !== null}
                                userId={userId}
                                folder="lekcje"
                                value={tresc.url}
                                onChange={(url) => setContent(mi, li, ci, (c) => ({ ...c, url }))}
                                ariaLabel={`Link do treści ${ci + 1} w lekcji ${mi + 1}.${li + 1}`}
                                placeholder={
                                  tresc.typ === 'wideo' ? 'Link do filmu (np. YouTube) albo wyślij plik' : 'https://…'
                                }
                              />
                            </div>
                          )}
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => setLesson(mi, li, (l) => ({ ...l, tresci: [...l.tresci, newContent()] }))}
                        className={ghostBtn}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Dodaj treść
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => setModule(mi, (m) => ({ ...m, lekcje: [...m.lekcje, newLesson()] }))}
                  className={ghostBtn}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Dodaj lekcję
                </button>
              </div>

              <div className="mt-5">
                <TestEditor
                  label={`moduł ${mi + 1}`}
                  test={modul.test}
                  onChange={(test) => setModule(mi, (m) => ({ ...m, test }))}
                  nextKey={nextKey}
                />
              </div>
            </fieldset>
          ))}

          <button type="button" onClick={() => setModuly((ms) => [...ms, newModule()])} className={ghostBtn}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Dodaj moduł
          </button>
        </div>
      </Section>

      <div role="status" aria-live="polite">
        {saved && (
          <p className="flex items-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            Zmiany zostały zapisane.
          </p>
        )}
      </div>

      <div role="alert" aria-live="assertive">
        {error && (
          <p className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center rounded-full bg-red-600 px-8 py-3 text-base font-semibold text-white shadow-md transition-all hover:bg-red-700 hover:shadow-lg active:scale-95 disabled:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
        >
          {pending ? 'Zapisywanie…' : isEdit ? 'Zapisz zmiany' : ukryty ? 'Zapisz szkic' : 'Opublikuj kurs'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={`${ghostBtn} !px-5 !py-3 !text-sm`}>
            Anuluj
          </button>
        )}
      </div>
    </form>
  );
}
