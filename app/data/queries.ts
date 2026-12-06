import { cache } from 'react';
import { createClient } from '@/utils/supabase/server';
import {
  COURSE_DETAIL_SELECT,
  COURSE_SELECT,
  mapCourse,
  mapCourseDetail,
  one,
  type Course,
  type CourseDetail,
  type CourseRow,
  type EnrolledCourse,
} from './courses';
import { ENROLLMENT_COMPLETED, type ContentType } from './constants';
import type { CourseInput } from './courseInput';

export interface Category {
  id: number;
  nazwa: string;
}

export interface LessonContent {
  id: number;
  typ: string;
  tresc: string | null;
  url: string | null;
}

/** `blocked` – kurs zablokowany przez administratora (nie da się go opublikować). */
export type TeacherCourse = Course & { enrolled: number; blocked: boolean };

/** Opublikowane kursy (najnowsze najpierw). RLS i tak ukrywa kursy z `ukryty = true`. */
export async function getPublishedCourses(limit?: number): Promise<Course[]> {
  const supabase = await createClient();
  let query = supabase
    .from('kursy')
    .select(COURSE_SELECT)
    .eq('ukryty', false)
    .order('utworzono', { ascending: false });
  if (limit) query = query.limit(limit);

  const { data, error } = await query;
  if (error) {
    console.error('getPublishedCourses:', error.message);
    return [];
  }
  return ((data ?? []) as unknown as CourseRow[]).map(mapCourse);
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('kategorie').select('id, nazwa').order('nazwa');
  if (error) {
    console.error('getCategories:', error.message);
    return [];
  }
  return (data ?? []) as Category[];
}

/** Kursy, na które zapisany jest uczeń – z obliczonym postępem (lekcje + testy modułów). */
export async function getMyCourses(userId: string): Promise<EnrolledCourse[]> {
  const supabase = await createClient();

  const [enrollments, progress, attempts, certificates] = await Promise.all([
    supabase
      .from('zapisy')
      .select(`kurs_id, status, zapisano, kursy(${COURSE_SELECT})`)
      .eq('uczen_id', userId)
      .order('zapisano', { ascending: false }),
    supabase.from('postep_lekcji').select('lekcja_id').eq('uczen_id', userId),
    supabase.from('proby_testu').select('test_id').eq('uczen_id', userId).eq('zaliczony', true),
    supabase.from('certyfikaty').select('numer, kurs_id').eq('uczen_id', userId),
  ]);

  if (enrollments.error) {
    console.error('getMyCourses:', enrollments.error.message);
    return [];
  }

  const doneLessons = new Set<number>(((progress.data ?? []) as { lekcja_id: number }[]).map((p) => p.lekcja_id));
  const passedTests = new Set<number>(((attempts.data ?? []) as { test_id: number }[]).map((p) => p.test_id));
  const certByCourse = new Map<number, string>(
    ((certificates.data ?? []) as { numer: string; kurs_id: number | null }[])
      .filter((c) => c.kurs_id !== null)
      .map((c) => [c.kurs_id as number, c.numer]),
  );
  const rows = (enrollments.data ?? []) as unknown as {
    status: string;
    kursy: CourseRow | CourseRow[] | null;
  }[];

  const result: EnrolledCourse[] = [];
  for (const row of rows) {
    const courseRow = one(row.kursy);
    if (!courseRow) continue; // kurs został ukryty lub usunięty
    const course = mapCourse(courseRow);

    const lessonsDone = course.lessonIds.filter((id) => doneLessons.has(id)).length;
    const testsPassed = course.testIds.filter((id) => passedTests.has(id)).length;
    const totalSteps = course.lessonIds.length + course.testIds.length;
    const completedSteps = lessonsDone + testsPassed;
    const nextLesson = course.lessonIds.find((id) => !doneLessons.has(id)) ?? course.lessonIds[0];

    result.push({
      course,
      completedSteps,
      totalSteps,
      progress: totalSteps === 0 ? 0 : Math.round((completedSteps / totalSteps) * 100),
      completed: row.status === ENROLLMENT_COMPLETED,
      certificateNumber: certByCourse.get(course.id) ?? null,
      // Gdy wszystkie lekcje są zrobione, a czeka jeszcze test – prowadzimy na stronę kursu.
      continueHref:
        nextLesson && lessonsDone < course.lessonIds.length
          ? `/kursy/${course.id}/lekcje/${nextLesson}`
          : `/kursy/${course.id}`,
    });
  }
  return result;
}

/** `cache`: w jednym żądaniu (np. tytuł strony + treść) kurs pobierany jest tylko raz. */
export const getCourseDetail = cache(async (id: number): Promise<CourseDetail | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from('kursy').select(COURSE_DETAIL_SELECT).eq('id', id).maybeSingle();
  if (error) {
    console.error('getCourseDetail:', error.message);
    return null;
  }
  return data ? mapCourseDetail(data as unknown as CourseRow) : null;
});

/** Status zapisu użytkownika na kurs ('aktywny' / 'ukonczony') albo null, gdy nie jest zapisany. */
export async function getEnrollmentStatus(userId: string, courseId: number): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('zapisy')
    .select('status')
    .eq('uczen_id', userId)
    .eq('kurs_id', courseId)
    .limit(1);
  const row = (data ?? [])[0] as { status: string } | undefined;
  return row ? row.status : null;
}

export async function isEnrolled(userId: string, courseId: number): Promise<boolean> {
  return (await getEnrollmentStatus(userId, courseId)) !== null;
}

/** Id lekcji ukończonych przez użytkownika (wśród podanych lekcji). */
export async function getCompletedLessonIds(userId: string, lessonIds: number[]): Promise<Set<number>> {
  if (lessonIds.length === 0) return new Set();
  const supabase = await createClient();
  const { data } = await supabase
    .from('postep_lekcji')
    .select('lekcja_id')
    .eq('uczen_id', userId)
    .in('lekcja_id', lessonIds);
  return new Set(((data ?? []) as { lekcja_id: number }[]).map((r) => r.lekcja_id));
}

export async function getLessonContents(lessonId: number): Promise<LessonContent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tresci_lekcji')
    .select('id, typ, tresc, url, pozycja')
    .eq('lekcja_id', lessonId)
    .order('pozycja');
  if (error) {
    console.error('getLessonContents:', error.message);
    return [];
  }
  return (data ?? []) as LessonContent[];
}

/** Wszystkie kursy nauczyciela (także ukryte) z liczbą zapisanych uczniów. */
export async function getTeacherCourses(teacherId: string): Promise<TeacherCourse[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('kursy')
    .select(`${COURSE_SELECT}, zapisy(count)`)
    .eq('nauczyciel_id', teacherId)
    .order('utworzono', { ascending: false });

  if (error) {
    console.error('getTeacherCourses:', error.message);
    return [];
  }

  // Osobne zapytanie: kolumna `zablokowany` pojawia się dopiero po uruchomieniu supabase/panel_admina.sql.
  const { data: blockedRows } = await supabase
    .from('kursy')
    .select('id')
    .eq('nauczyciel_id', teacherId)
    .eq('zablokowany', true);
  const blocked = new Set(((blockedRows ?? []) as { id: number }[]).map((r) => r.id));

  return ((data ?? []) as unknown as CourseRow[]).map((row) => ({
    ...mapCourse(row),
    enrolled: row.zapisy?.[0]?.count ?? 0,
    blocked: blocked.has(row.id),
  }));
}

/* ------------------------- testy modułów, certyfikaty, statystyki ------------------------- */

export interface TestQuestion {
  id: number;
  tresc: string;
  odpowiedzi: { id: number; tresc: string }[];
}
export interface TestData {
  id: number;
  tytul: string;
  prog: number;
  pytania: TestQuestion[];
}

/** Test modułu w wersji dla ucznia (bez informacji o poprawnych odpowiedziach). */
export async function getModuleTest(moduleId: number): Promise<TestData | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('pobierz_test', { p_modul_id: moduleId });
  if (error) {
    console.error('getModuleTest:', error.message);
    return null;
  }
  return (data as TestData | null) ?? null;
}

export interface ModuleTestInfo {
  testId: number;
  threshold: number;
  passed: boolean;
  /** Najlepszy dotychczasowy wynik w procentach (null = brak prób). */
  best: number | null;
}

/** Testy podanych modułów wraz ze stanem zaliczenia przez użytkownika. Klucz mapy: id modułu. */
export async function getModuleTests(moduleIds: number[], userId: string | null): Promise<Map<number, ModuleTestInfo>> {
  const result = new Map<number, ModuleTestInfo>();
  if (moduleIds.length === 0) return result;

  const supabase = await createClient();
  const { data: tests } = await supabase.from('testy').select('id, modul_id, prog_zaliczenia').in('modul_id', moduleIds);
  const rows = (tests ?? []) as { id: number; modul_id: number; prog_zaliczenia: number }[];
  if (rows.length === 0) return result;

  const attempts = new Map<number, { passed: boolean; best: number }>();
  if (userId) {
    const { data } = await supabase
      .from('proby_testu')
      .select('test_id, wynik, zaliczony')
      .eq('uczen_id', userId)
      .in('test_id', rows.map((t) => t.id));
    for (const a of (data ?? []) as { test_id: number; wynik: number; zaliczony: boolean }[]) {
      const prev = attempts.get(a.test_id);
      attempts.set(a.test_id, {
        passed: (prev?.passed ?? false) || a.zaliczony,
        best: Math.max(prev?.best ?? 0, a.wynik),
      });
    }
  }

  for (const t of rows) {
    const a = attempts.get(t.id);
    result.set(t.modul_id, {
      testId: t.id,
      threshold: t.prog_zaliczenia,
      passed: a?.passed ?? false,
      best: a ? a.best : null,
    });
  }
  return result;
}

export interface Certificate {
  numer: string;
  wystawiono: string;
  tytulKursu: string;
  nazwaUcznia: string;
  nazwaNauczyciela: string;
}

export async function getCertificateByNumber(numer: string, userId: string): Promise<Certificate | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('certyfikaty')
    .select('numer, wystawiono, tytul_kursu, nazwa_ucznia, nazwa_nauczyciela')
    .eq('numer', numer)
    .eq('uczen_id', userId)
    .maybeSingle();
  if (!data) return null;
  const row = data as { numer: string; wystawiono: string; tytul_kursu: string; nazwa_ucznia: string; nazwa_nauczyciela: string };
  return {
    numer: row.numer,
    wystawiono: row.wystawiono,
    tytulKursu: row.tytul_kursu,
    nazwaUcznia: row.nazwa_ucznia,
    nazwaNauczyciela: row.nazwa_nauczyciela,
  };
}

export async function getCertificateNumberForCourse(userId: string, courseId: number): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('certyfikaty')
    .select('numer')
    .eq('uczen_id', userId)
    .eq('kurs_id', courseId)
    .maybeSingle();
  return (data as { numer: string } | null)?.numer ?? null;
}

export interface CourseStats {
  lessons: number;
  tests: number;
  students: {
    id: string;
    name: string;
    status: string;
    enrolledAt: string;
    doneLessons: number;
    passedTests: number;
  }[];
}

/** Statystyki kursu dla jego autora (funkcja SQL `statystyki_kursu`). Zwraca null, gdy brak uprawnień. */
export async function getCourseStats(courseId: number): Promise<CourseStats | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('statystyki_kursu', { p_kurs_id: courseId });
  if (error || !data) {
    if (error) console.error('getCourseStats:', error.message);
    return null;
  }
  const raw = data as {
    lekcje: number;
    testy: number;
    uczniowie: {
      id: string;
      imie: string;
      status: string;
      zapisano: string;
      ukonczone_lekcje: number;
      zaliczone_testy: number;
    }[];
  };
  return {
    lessons: raw.lekcje,
    tests: raw.testy,
    students: raw.uczniowie.map((u) => ({
      id: u.id,
      name: u.imie,
      status: u.status,
      enrolledAt: u.zapisano,
      doneLessons: u.ukonczone_lekcje,
      passedTests: u.zaliczone_testy,
    })),
  };
}

/* ------------------------- edycja kursu ------------------------- */

export interface CourseEditData {
  id: number;
  tytul: string;
  opis: string;
  kategoriaId: number | null;
  miniaturkaUrl: string;
  ukryty: boolean;
}

/** Podstawowe dane kursu do formularza edycji – tylko dla jego autora. */
export async function getCourseForEdit(courseId: number, teacherId: string): Promise<CourseEditData | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('kursy')
    .select('id, tytul, opis, kategoria_id, miniaturka_url, ukryty')
    .eq('id', courseId)
    .eq('nauczyciel_id', teacherId)
    .maybeSingle();
  if (error) {
    console.error('getCourseForEdit:', error.message);
    return null;
  }
  if (!data) return null;
  const row = data as {
    id: number;
    tytul: string;
    opis: string | null;
    kategoria_id: number | null;
    miniaturka_url: string | null;
    ukryty: boolean;
  };
  return {
    id: row.id,
    tytul: row.tytul,
    opis: row.opis ?? '',
    kategoriaId: row.kategoria_id,
    miniaturkaUrl: row.miniaturka_url ?? '',
    ukryty: row.ukryty,
  };
}

interface EditRow {
  tytul: string;
  opis: string;
  kategoria_id: number | null;
  miniaturka_url: string;
  ukryty: boolean;
  moduly: {
    id: number;
    tytul: string;
    lekcje: { id: number; tytul: string; tresci: { typ: ContentType; tresc: string; url: string }[] }[];
    test: { prog: number; pytania: { tresc: string; odpowiedzi: { tresc: string; poprawna: boolean }[] }[] } | null;
  }[];
}

/**
 * Cała struktura kursu (moduły, lekcje, treści, testy z poprawnymi odpowiedziami) do formularza edycji.
 * Funkcja SQL `pobierz_kurs_do_edycji` z pliku supabase/edycja_kursu.sql zwraca dane tylko autorowi.
 * `missingFunction` = funkcja nie została jeszcze dodana w Supabase.
 */
export async function getCourseFullForEdit(
  courseId: number,
): Promise<{ course: CourseInput | null; missingFunction: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('pobierz_kurs_do_edycji', { p_kurs_id: courseId });
  if (error) {
    console.error('getCourseFullForEdit:', error.message);
    return { course: null, missingFunction: error.code === 'PGRST202' };
  }
  if (!data) return { course: null, missingFunction: false };

  const row = data as EditRow;
  return {
    missingFunction: false,
    course: {
      tytul: row.tytul,
      opis: row.opis,
      kategoriaId: row.kategoria_id,
      miniaturkaUrl: row.miniaturka_url,
      ukryty: row.ukryty,
      moduly: row.moduly.map((m) => ({
        id: m.id,
        tytul: m.tytul,
        lekcje: m.lekcje.map((l) => ({ id: l.id, tytul: l.tytul, tresci: l.tresci })),
        test: m.test,
      })),
    },
  };
}
