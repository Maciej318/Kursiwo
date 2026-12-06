'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentProfile } from '@/utils/auth';
import { createClient } from '@/utils/supabase/server';
import { ROLES } from '../data/constants';
import {
  validateCourseDetails,
  validateCourseInput,
  type CourseDetailsInput,
  type CourseInput,
} from '../data/courseInput';

export type CreateCourseResult = { ok: true; id: number } | { ok: false; error: string };
export type UpdateCourseResult = { ok: true } | { ok: false; error: string };

function revalidateCourses() {
  revalidatePath('/');
  revalidatePath('/kursy');
  revalidatePath('/panel-nauczyciela');
}

async function requireTeacher() {
  const profile = await getCurrentProfile();
  return profile && profile.role === ROLES.teacher ? profile : null;
}

/** Dane formularza → format funkcji SQL `utworz_kurs` / `edytuj_kurs` (przy edycji z id modułów i lekcji). */
function toPayload(input: CourseInput) {
  return {
    tytul: input.tytul.trim(),
    opis: input.opis?.trim() ?? '',
    kategoria_id: input.kategoriaId,
    miniaturka_url: input.miniaturkaUrl?.trim() ?? '',
    ukryty: input.ukryty,
    moduly: input.moduly.map((m) => ({
      id: m.id ?? null,
      tytul: m.tytul.trim(),
      lekcje: m.lekcje.map((l) => ({
        id: l.id ?? null,
        tytul: l.tytul.trim(),
        tresci: l.tresci.map((c) => ({
          typ: c.typ,
          tresc: c.typ === 'tekst' ? c.tresc.trim() : null,
          url: c.typ === 'tekst' ? null : c.url.trim(),
        })),
      })),
      test: m.test
        ? {
            prog: m.test.prog,
            pytania: m.test.pytania.map((q) => ({
              tresc: q.tresc.trim(),
              odpowiedzi: q.odpowiedzi.map((a) => ({ tresc: a.tresc.trim(), poprawna: a.poprawna })),
            })),
          }
        : null,
    })),
  };
}

/**
 * Tworzy kurs wraz z modułami, lekcjami i treściami w jednej transakcji
 * (funkcja SQL `utworz_kurs` z pliku supabase/setup.sql).
 */
export async function createCourse(input: CourseInput): Promise<CreateCourseResult> {
  if (!(await requireTeacher())) return { ok: false, error: 'Tylko nauczyciele mogą tworzyć kursy.' };

  const problem = validateCourseInput(input);
  if (problem) return { ok: false, error: problem };

  const payload = toPayload(input);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('utworz_kurs', { p: payload });

  if (error) {
    console.error('createCourse:', error.message);
    return {
      ok: false,
      error: 'Nie udało się zapisać kursu. Upewnij się, że w Supabase wykonano skrypt supabase/setup.sql.',
    };
  }

  revalidateCourses();
  return { ok: true, id: Number(data) };
}

/** Zapisuje zmienione podstawowe dane kursu (tytuł, opis, kategoria, miniaturka). */
export async function updateCourse(courseId: number, input: CourseDetailsInput): Promise<UpdateCourseResult> {
  const profile = await requireTeacher();
  if (!profile) return { ok: false, error: 'Tylko nauczyciele mogą edytować kursy.' };
  if (!Number.isInteger(courseId)) return { ok: false, error: 'Nieprawidłowy kurs.' };

  const problem = validateCourseDetails(input);
  if (problem) return { ok: false, error: problem };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('kursy')
    .update({
      tytul: input.tytul.trim(),
      opis: input.opis?.trim() ?? '',
      kategoria_id: input.kategoriaId ?? null,
      miniaturka_url: input.miniaturkaUrl?.trim() ?? '',
    })
    .eq('id', courseId)
    .eq('nauczyciel_id', profile.id)
    .select('id');

  if (error) {
    console.error('updateCourse:', error.message);
    return { ok: false, error: 'Nie udało się zapisać zmian. Spróbuj ponownie.' };
  }
  // RLS albo zły autor: nic nie zostało zmienione.
  if (!data || data.length === 0) return { ok: false, error: 'Nie znaleziono kursu albo nie masz uprawnień do jego edycji.' };

  revalidateCourses();
  revalidatePath(`/kursy/${courseId}`, 'layout');
  revalidatePath('/moje-kursy');
  return { ok: true };
}

/** Ukrywa kurs przed uczniami albo go publikuje. */
export async function setCourseHidden(courseId: number, hidden: boolean): Promise<void> {
  const profile = await requireTeacher();
  if (!profile) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from('kursy')
    .update({ ukryty: hidden })
    .eq('id', courseId)
    .eq('nauczyciel_id', profile.id);
  if (error) console.error('setCourseHidden:', error.message);

  revalidateCourses();
}

/** Trwale usuwa kurs (wraz z modułami, lekcjami, zapisami i postępem) – funkcja SQL `usun_kurs`. */
export async function deleteCourse(courseId: number): Promise<void> {
  if (!(await requireTeacher())) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc('usun_kurs', { p_kurs_id: courseId });
  if (error) console.error('deleteCourse:', error.message);

  revalidateCourses();
  revalidatePath('/moje-kursy');
}

/**
 * Zapisuje pełną edycję kursu: dane, moduły, lekcje, treści i testy (funkcja SQL `edytuj_kurs`
 * z pliku supabase/edycja_kursu.sql). Moduły i lekcje z id są aktualizowane, więc postęp uczniów zostaje.
 */
export async function saveCourseEdits(courseId: number, input: CourseInput): Promise<UpdateCourseResult> {
  if (!(await requireTeacher())) return { ok: false, error: 'Tylko nauczyciele mogą edytować kursy.' };
  if (!Number.isInteger(courseId)) return { ok: false, error: 'Nieprawidłowy kurs.' };

  const problem = validateCourseInput(input);
  if (problem) return { ok: false, error: problem };

  const supabase = await createClient();
  const { error } = await supabase.rpc('edytuj_kurs', { p_kurs_id: courseId, p: toPayload(input) });

  if (error) {
    console.error('saveCourseEdits:', error.message);
    if (error.code === 'PGRST202') {
      return { ok: false, error: 'Brakuje funkcji edycji w bazie. Uruchom w Supabase plik supabase/edycja_kursu.sql.' };
    }
    return {
      ok: false,
      error: error.code === 'P0001' ? error.message : 'Nie udało się zapisać zmian. Spróbuj ponownie.',
    };
  }

  revalidateCourses();
  revalidatePath(`/kursy/${courseId}`, 'layout');
  revalidatePath(`/panel-nauczyciela/kurs/${courseId}`, 'layout');
  revalidatePath('/moje-kursy');
  return { ok: true };
}
