import { CONTENT_TYPES, MAX_ANSWERS, MIN_ANSWERS, type ContentType } from './constants';

export interface ContentInput {
  typ: ContentType;
  tresc: string;
  url: string;
}
export interface LessonInput {
  /** Id istniejącej lekcji (tylko przy edycji kursu) – dzięki niemu zostaje postęp uczniów. */
  id?: number;
  tytul: string;
  tresci: ContentInput[];
}
export interface AnswerInput {
  tresc: string;
  poprawna: boolean;
}
export interface QuestionInput {
  tresc: string;
  /** Pytania jednokrotnego wyboru: dokładnie jedna odpowiedź ma `poprawna: true`. */
  odpowiedzi: AnswerInput[];
}
export interface TestInput {
  /** Próg zaliczenia w procentach (1–100). */
  prog: number;
  pytania: QuestionInput[];
}
export interface ModuleInput {
  /** Id istniejącego modułu (tylko przy edycji kursu). */
  id?: number;
  tytul: string;
  lekcje: LessonInput[];
  /** Test na koniec modułu (opcjonalny w szkicu, wymagany w opublikowanym kursie). */
  test: TestInput | null;
}
export interface CourseInput {
  tytul: string;
  opis: string;
  kategoriaId: number | null;
  miniaturkaUrl: string;
  ukryty: boolean;
  moduly: ModuleInput[];
}

export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Wspólna walidacja formularza kursu – używana w przeglądarce (szybki feedback)
 * i w Server Action (bo dane z klienta nigdy nie są zaufane).
 * Zwraca komunikat błędu albo null, gdy dane są poprawne.
 */
/** Obrazek z folderu `public` aplikacji (np. „/courses/japan.jpg”) – używany przez przykładowe kursy. */
export function isLocalImagePath(value: string): boolean {
  return /^\/(?!\/)[A-Za-z0-9_\-/.]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(value) && !value.includes('..');
}

/** Podstawowe dane kursu – edytowane w panelu nauczyciela bez zmiany programu. */
export type CourseDetailsInput = Pick<CourseInput, 'tytul' | 'opis' | 'kategoriaId' | 'miniaturkaUrl'>;

/** Walidacja tytułu, opisu i miniaturki – wspólna dla tworzenia i edycji kursu. */
export function validateCourseDetails(input: CourseDetailsInput): string | null {
  if (!input || typeof input !== 'object') return 'Nieprawidłowe dane formularza.';
  if (typeof input.tytul !== 'string' || input.tytul.trim().length < 3) return 'Tytuł kursu musi mieć co najmniej 3 znaki.';
  if (input.tytul.trim().length > 120) return 'Tytuł kursu jest za długi (maks. 120 znaków).';
  if (input.opis != null && typeof input.opis !== 'string') return 'Nieprawidłowy opis kursu.';
  if (typeof input.opis === 'string' && input.opis.length > 2000) return 'Opis kursu jest za długi (maks. 2000 znaków).';
  if (input.kategoriaId != null && !Number.isInteger(input.kategoriaId)) return 'Nieprawidłowa kategoria.';
  if (
    input.miniaturkaUrl &&
    (typeof input.miniaturkaUrl !== 'string' ||
      !(isHttpUrl(input.miniaturkaUrl.trim()) || isLocalImagePath(input.miniaturkaUrl.trim())))
  ) {
    return 'Adres miniaturki musi być poprawnym linkiem (http/https).';
  }
  return null;
}

export function validateCourseInput(input: CourseInput): string | null {
  const detailsProblem = validateCourseDetails(input);
  if (detailsProblem) return detailsProblem;
  if (!Array.isArray(input.moduly)) return 'Nieprawidłowa struktura kursu.';
  if (!input.ukryty && input.moduly.length === 0) {
    return 'Opublikowany kurs musi mieć co najmniej jeden moduł. Dodaj moduł albo zapisz kurs jako ukryty.';
  }

  const allowed = CONTENT_TYPES.map((t) => t.value as string);

  for (const [mi, m] of input.moduly.entries()) {
    const mLabel = `Moduł ${mi + 1}`;
    if (!m?.tytul?.trim()) return `${mLabel}: podaj tytuł modułu.`;
    if (m.id !== undefined && !Number.isInteger(m.id)) return `${mLabel}: nieprawidłowy identyfikator.`;
    if (!Array.isArray(m.lekcje)) return `${mLabel}: nieprawidłowa struktura.`;
    if (!input.ukryty && m.lekcje.length === 0) return `${mLabel}: dodaj co najmniej jedną lekcję.`;
    // Żeby opublikować kurs z certyfikatem, każdy moduł musi kończyć się testem.
    // (Aby test był opcjonalny także w opublikowanym kursie, usuń te dwie linie.)
    if (!input.ukryty && !m.test) return `${mLabel}: dodaj test końcowy modułu (albo zapisz kurs jako ukryty).`;

    for (const [li, l] of m.lekcje.entries()) {
      const lLabel = `${mLabel}, lekcja ${li + 1}`;
      if (!l?.tytul?.trim()) return `${lLabel}: podaj tytuł lekcji.`;
      if (l.id !== undefined && !Number.isInteger(l.id)) return `${lLabel}: nieprawidłowy identyfikator.`;
      if (!Array.isArray(l.tresci)) return `${lLabel}: nieprawidłowa struktura.`;

      for (const [ci, c] of l.tresci.entries()) {
        const cLabel = `${lLabel}, treść ${ci + 1}`;
        if (!allowed.includes(c?.typ)) return `${cLabel}: nieznany typ treści.`;
        if (c.typ === 'tekst') {
          if (!c.tresc?.trim()) return `${cLabel}: wpisz tekst.`;
        } else if (!c.url?.trim() || !isHttpUrl(c.url.trim())) {
          return `${cLabel}: podaj poprawny link (http/https).`;
        }
      }
    }

    if (m.test) {
      const tLabel = `${mLabel}, test`;
      if (!Number.isInteger(m.test.prog) || m.test.prog < 1 || m.test.prog > 100) {
        return `${tLabel}: próg zaliczenia musi być liczbą całkowitą od 1 do 100.`;
      }
      if (!Array.isArray(m.test.pytania) || m.test.pytania.length === 0) {
        return `${tLabel}: dodaj co najmniej jedno pytanie.`;
      }
      for (const [qi, q] of m.test.pytania.entries()) {
        const qLabel = `${tLabel}, pytanie ${qi + 1}`;
        if (!q?.tresc?.trim()) return `${qLabel}: wpisz treść pytania.`;
        if (!Array.isArray(q.odpowiedzi) || q.odpowiedzi.length < MIN_ANSWERS || q.odpowiedzi.length > MAX_ANSWERS) {
          return `${qLabel}: podaj od ${MIN_ANSWERS} do ${MAX_ANSWERS} odpowiedzi.`;
        }
        if (q.odpowiedzi.some((a) => !a?.tresc?.trim())) return `${qLabel}: uzupełnij treść wszystkich odpowiedzi.`;
        if (q.odpowiedzi.filter((a) => a.poprawna).length !== 1) return `${qLabel}: zaznacz dokładnie jedną poprawną odpowiedź.`;
      }
    }
  }
  return null;
}
