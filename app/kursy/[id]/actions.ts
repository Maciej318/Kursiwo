'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentProfile } from '@/utils/auth';
import { createClient } from '@/utils/supabase/server';
import { ENROLLMENT_ACTIVE } from '../../data/constants';
import { isEnrolled } from '../../data/queries';

/** Zapis zalogowanego użytkownika na kurs (wpis w tabeli `zapisy`). */
export async function enrollInCourse(courseId: number): Promise<void> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/logowanie?next=/kursy/${courseId}`);

  if (!(await isEnrolled(profile.id, courseId))) {
    const supabase = await createClient();
    const { error } = await supabase
      .from('zapisy')
      .insert({ uczen_id: profile.id, kurs_id: courseId, status: ENROLLMENT_ACTIVE });
    if (error) {
      console.error('enrollInCourse:', error.message);
      redirect(`/kursy/${courseId}?blad=zapis`);
    }
  }

  revalidatePath('/moje-kursy');
  revalidatePath(`/kursy/${courseId}`);
  redirect(`/kursy/${courseId}`);
}

/**
 * Oznacza lekcję jako ukończoną albo cofa to oznaczenie. Funkcja SQL przelicza też,
 * czy kurs jest już ukończony (wszystkie lekcje + zaliczone testy) i wystawia certyfikat.
 */
export async function setLessonCompleted(courseId: number, lessonId: number, completed: boolean): Promise<void> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/logowanie?next=/kursy/${courseId}/lekcje/${lessonId}`);

  const supabase = await createClient();
  const { error } = await supabase.rpc('ustaw_lekcje_ukonczona', { p_lekcja_id: lessonId, p_ukonczona: completed });
  if (error) console.error('setLessonCompleted:', error.message);

  revalidatePath('/moje-kursy');
  revalidatePath(`/kursy/${courseId}`);
  revalidatePath(`/kursy/${courseId}/lekcje/${lessonId}`);
}

/** Opuszczenie kursu (usuwa zapis, postęp i próby testów z tego kursu). */
export async function leaveCourse(courseId: number): Promise<void> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/logowanie?next=/kursy/${courseId}`);

  const supabase = await createClient();
  const { error } = await supabase.rpc('opusc_kurs', { p_kurs_id: courseId });
  if (error) console.error('leaveCourse:', error.message);

  revalidatePath('/moje-kursy');
  revalidatePath(`/kursy/${courseId}`, 'layout');
  redirect(`/kursy/${courseId}`);
}

export type SubmitTestResult =
  | {
      ok: true;
      score: number;
      passed: boolean;
      threshold: number;
      correct: number;
      total: number;
      courseCompleted: boolean;
    }
  | { ok: false; error: string };

/** Ocenia test modułu po stronie bazy (poprawne odpowiedzi nigdy nie trafiają do przeglądarki). */
export async function submitModuleTest(
  courseId: number,
  testId: number,
  answers: Record<string, number>,
): Promise<SubmitTestResult> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: 'Zaloguj się, aby rozwiązać test.' };

  const clean: Record<string, number> = {};
  for (const [question, answer] of Object.entries(answers ?? {})) {
    if (Number.isInteger(Number(question)) && Number.isInteger(answer)) clean[question] = answer;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('zloz_test', { p_test_id: testId, p_odpowiedzi: clean });

  if (error) {
    console.error('submitModuleTest:', error.message);
    // P0001 = komunikat celowo zgłoszony w funkcji SQL (bezpieczny dla użytkownika)
    return { ok: false, error: error.code === 'P0001' ? error.message : 'Nie udało się zapisać wyniku. Spróbuj ponownie.' };
  }

  const r = data as {
    wynik: number;
    zaliczony: boolean;
    prog: number;
    poprawne: number;
    razem: number;
    kurs_ukonczony: boolean;
  };

  revalidatePath('/moje-kursy');
  revalidatePath(`/kursy/${courseId}`);

  return {
    ok: true,
    score: r.wynik,
    passed: r.zaliczony,
    threshold: r.prog,
    correct: r.poprawne,
    total: r.razem,
    courseCompleted: r.kurs_ukonczony,
  };
}
