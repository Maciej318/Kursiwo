/**
 * Typy i mapowanie danych kursów z Supabase na obiekty używane w interfejsie.
 * Plik jest „czysty” (bez importów serwerowych), więc można go importować także w komponentach klienckich.
 */

/** Ułożone po pozycji id lekcji kursu – potrzebne do paska postępu i przycisku „Kontynuuj”. */
export interface Course {
  id: number;
  category: string;
  title: string;
  description: string;
  /** URL miniaturki albo null, gdy nauczyciel jej nie podał. */
  imageSrc: string | null;
  teacherName: string;
  modulesCount: number;
  lessonsCount: number;
  lessonIds: number[];
  /** Id testów modułów (jeden test na moduł, jeśli nauczyciel go dodał). */
  testIds: number[];
  hidden: boolean;
}

export interface EnrolledCourse {
  course: Course;
  /** Postęp w procentach (0–100) – liczy ukończone lekcje oraz zaliczone testy modułów. */
  progress: number;
  completedSteps: number;
  totalSteps: number;
  /** Status kursu: ukończony = wszystkie lekcje + wszystkie testy zaliczone. */
  completed: boolean;
  /** Numer certyfikatu (jeśli wystawiony) – adres: /certyfikat/<numer>. */
  certificateNumber: string | null;
  /** Dokąd prowadzi przycisk „Kontynuuj naukę”. */
  continueHref: string;
}

export interface CourseDetail {
  id: number;
  title: string;
  description: string;
  category: string;
  imageSrc: string | null;
  teacherId: string;
  teacherName: string;
  hidden: boolean;
  modules: { id: number; title: string; lessons: { id: number; title: string }[] }[];
}

type One<T> = T | T[] | null;

/** PostgREST zwraca relacje „do jednego” jako obiekt, ale typy bywają tablicą – ujednolicamy. */
export function one<T>(value: One<T> | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

interface LessonRow {
  id: number;
  tytul?: string;
  pozycja: number;
}
interface ModuleRow {
  id: number;
  tytul?: string;
  pozycja: number;
  testy?: One<{ id: number }>;
  lekcje: LessonRow[] | null;
}

export interface CourseRow {
  id: number;
  tytul: string;
  opis: string | null;
  miniaturka_url: string | null;
  ukryty: boolean;
  nauczyciel_id?: string;
  kategorie: One<{ nazwa: string }>;
  profile: One<{ imie_nazwisko: string | null }>;
  moduly: ModuleRow[] | null;
  zapisy?: { count: number }[] | null;
}

/** Zapytanie select (PostgREST) pobierające kurs razem z kategorią, nauczycielem i strukturą modułów. */
export const COURSE_SELECT =
  'id, tytul, opis, miniaturka_url, ukryty, nauczyciel_id, kategorie(nazwa), profile:profile!nauczyciel_id(imie_nazwisko), moduly(id, pozycja, testy(id), lekcje(id, pozycja))';

export const COURSE_DETAIL_SELECT =
  'id, tytul, opis, miniaturka_url, ukryty, nauczyciel_id, kategorie(nazwa), profile:profile!nauczyciel_id(imie_nazwisko), moduly(id, tytul, pozycja, lekcje(id, tytul, pozycja))';

const byPosition = <T extends { pozycja: number }>(a: T, b: T) => a.pozycja - b.pozycja;

export function mapCourse(row: CourseRow): Course {
  const modules = [...(row.moduly ?? [])].sort(byPosition);
  const lessonIds = modules.flatMap((m) => [...(m.lekcje ?? [])].sort(byPosition).map((l) => l.id));

  const testIds = modules.flatMap((m) => {
    const test = one(m.testy);
    return test ? [test.id] : [];
  });

  return {
    id: row.id,
    category: one(row.kategorie)?.nazwa ?? 'Inne',
    title: row.tytul,
    description: row.opis ?? '',
    imageSrc: row.miniaturka_url || null,
    teacherName: one(row.profile)?.imie_nazwisko || 'Nauczyciel Kursiwo',
    modulesCount: modules.length,
    lessonsCount: lessonIds.length,
    lessonIds,
    testIds,
    hidden: row.ukryty,
  };
}

export function mapCourseDetail(row: CourseRow): CourseDetail {
  const modules = [...(row.moduly ?? [])].sort(byPosition);

  return {
    id: row.id,
    title: row.tytul,
    description: row.opis ?? '',
    category: one(row.kategorie)?.nazwa ?? 'Inne',
    imageSrc: row.miniaturka_url || null,
    teacherId: row.nauczyciel_id ?? '',
    teacherName: one(row.profile)?.imie_nazwisko || 'Nauczyciel Kursiwo',
    hidden: row.ukryty,
    modules: modules.map((m) => ({
      id: m.id,
      title: m.tytul ?? '',
      lessons: [...(m.lekcje ?? [])]
        .sort(byPosition)
        .map((l) => ({ id: l.id, title: l.tytul ?? '' })),
    })),
  };
}

export function pluralize(n: number, one_: string, few: string, many: string) {
  if (n === 1) return one_;
  const lastTwo = n % 100;
  const last = n % 10;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return few;
  return many;
}
