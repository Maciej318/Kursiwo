'use server';

import { revalidatePath } from 'next/cache';
import type { PostgrestError } from '@supabase/supabase-js';
import { getCurrentProfile } from '@/utils/auth';
import { createClient } from '@/utils/supabase/server';
import { ROLES, type Role } from '../data/constants';

export type AdminActionResult = { ok: true } | { ok: false; error: string };

async function isAdmin() {
  const profile = await getCurrentProfile();
  return profile?.role === ROLES.admin;
}

/** Komunikaty zgłoszone celowo w funkcjach SQL (kod P0001) są bezpieczne do pokazania. */
function toResult(error: PostgrestError | null, context: string): AdminActionResult {
  if (!error) return { ok: true };
  console.error(`${context}:`, error.message);
  if (error.code === 'P0001') return { ok: false, error: error.message };
  if (error.code === 'PGRST202') {
    return { ok: false, error: 'Brakuje funkcji panelu w bazie. Uruchom w Supabase plik supabase/panel_admina.sql.' };
  }
  return { ok: false, error: 'Operacja się nie udała. Spróbuj ponownie.' };
}

function revalidateAll() {
  revalidatePath('/', 'layout');
}

const VALID_ROLES: Role[] = [ROLES.student, ROLES.teacher, ROLES.admin];

export async function saveUser(
  userId: string,
  data: { name: string; role: Role; blocked: boolean },
): Promise<AdminActionResult> {
  if (!(await isAdmin())) return { ok: false, error: 'Brak uprawnień administratora.' };
  if (typeof userId !== 'string' || !data || typeof data.name !== 'string') {
    return { ok: false, error: 'Nieprawidłowe dane.' };
  }
  if (data.name.trim().length < 2) return { ok: false, error: 'Imię i nazwisko musi mieć co najmniej 2 znaki.' };
  if (data.name.trim().length > 120) return { ok: false, error: 'Imię i nazwisko jest za długie.' };
  if (!VALID_ROLES.includes(data.role)) return { ok: false, error: 'Nieznana rola.' };

  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_zapisz_uzytkownika', {
    p_id: userId,
    p_imie: data.name.trim(),
    p_rola: data.role,
    p_zablokowany: Boolean(data.blocked),
  });
  const result = toResult(error, 'saveUser');
  if (result.ok) revalidateAll();
  return result;
}

export async function deleteUser(userId: string): Promise<AdminActionResult> {
  if (!(await isAdmin())) return { ok: false, error: 'Brak uprawnień administratora.' };
  if (typeof userId !== 'string') return { ok: false, error: 'Nieprawidłowe dane.' };

  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_usun_uzytkownika', { p_id: userId });
  const result = toResult(error, 'deleteUser');
  if (result.ok) revalidateAll();
  return result;
}

export async function setCourseBlocked(courseId: number, blocked: boolean): Promise<AdminActionResult> {
  if (!(await isAdmin())) return { ok: false, error: 'Brak uprawnień administratora.' };
  if (!Number.isInteger(courseId)) return { ok: false, error: 'Nieprawidłowy kurs.' };

  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_zablokuj_kurs', { p_kurs_id: courseId, p_zablokowany: Boolean(blocked) });
  const result = toResult(error, 'setCourseBlocked');
  if (result.ok) revalidateAll();
  return result;
}

export async function deleteCourseAsAdmin(courseId: number): Promise<AdminActionResult> {
  if (!(await isAdmin())) return { ok: false, error: 'Brak uprawnień administratora.' };
  if (!Number.isInteger(courseId)) return { ok: false, error: 'Nieprawidłowy kurs.' };

  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_usun_kurs', { p_kurs_id: courseId });
  const result = toResult(error, 'deleteCourseAsAdmin');
  if (result.ok) revalidateAll();
  return result;
}
