import { createClient } from '@/utils/supabase/server';
import { ROLES, type Role } from './constants';

/**
 * Dane panelu administratora – z funkcji SQL `admin_*` (plik supabase/panel_admina.sql).
 * Każda z nich sama sprawdza w bazie, czy wywołuje ją administrator.
 */

export interface AdminStats {
  users: number;
  students: number;
  teachers: number;
  admins: number;
  blockedUsers: number;
  courses: number;
  published: number;
  blockedCourses: number;
  enrollments: number;
  certificates: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  blocked: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
  coursesCount: number;
  enrollmentsCount: number;
}

export interface AdminCourse {
  id: number;
  title: string;
  author: string;
  teacherId: string;
  category: string;
  imageSrc: string | null;
  hidden: boolean;
  blocked: boolean;
  enrollments: number;
  createdAt: string | null;
}

export interface AdminData {
  stats: AdminStats | null;
  users: AdminUser[];
  courses: AdminCourse[];
  /** Funkcje SQL panelu nie zostały jeszcze dodane w Supabase. */
  missingFunctions: boolean;
  error: string | null;
}

function toRole(value: string): Role {
  return value === ROLES.admin ? ROLES.admin : value === ROLES.teacher ? ROLES.teacher : ROLES.student;
}

export async function getAdminData(): Promise<AdminData> {
  const supabase = await createClient();
  const [stats, users, courses] = await Promise.all([
    supabase.rpc('admin_statystyki'),
    supabase.rpc('admin_uzytkownicy'),
    supabase.rpc('admin_kursy'),
  ]);

  const firstError = stats.error ?? users.error ?? courses.error;
  if (firstError) {
    console.error('getAdminData:', firstError.message);
    return {
      stats: null,
      users: [],
      courses: [],
      missingFunctions: firstError.code === 'PGRST202',
      error: firstError.code === 'P0001' ? firstError.message : 'Nie udało się wczytać danych panelu.',
    };
  }

  const s = stats.data as Record<string, number>;
  const userRows = (users.data ?? []) as {
    id: string;
    imie_nazwisko: string;
    email: string;
    rola: string;
    zablokowany: boolean;
    utworzono: string | null;
    ostatnie_logowanie: string | null;
    kursy: number;
    zapisy: number;
  }[];
  const courseRows = (courses.data ?? []) as {
    id: number;
    tytul: string;
    autor: string;
    nauczyciel_id: string;
    kategoria: string;
    miniaturka_url: string;
    ukryty: boolean;
    zablokowany: boolean;
    zapisy: number;
    utworzono: string | null;
  }[];

  return {
    missingFunctions: false,
    error: null,
    stats: {
      users: s.uzytkownicy,
      students: s.uczniowie,
      teachers: s.nauczyciele,
      admins: s.admini,
      blockedUsers: s.zablokowani,
      courses: s.kursy,
      published: s.opublikowane,
      blockedCourses: s.zablokowane_kursy,
      enrollments: s.zapisy,
      certificates: s.certyfikaty,
    },
    users: userRows.map((u) => ({
      id: u.id,
      name: u.imie_nazwisko || 'Bez nazwy',
      email: u.email,
      role: toRole(u.rola),
      blocked: u.zablokowany,
      createdAt: u.utworzono,
      lastSignInAt: u.ostatnie_logowanie,
      coursesCount: u.kursy,
      enrollmentsCount: u.zapisy,
    })),
    courses: courseRows.map((c) => ({
      id: c.id,
      title: c.tytul,
      author: c.autor,
      teacherId: c.nauczyciel_id,
      category: c.kategoria,
      imageSrc: c.miniaturka_url || null,
      hidden: c.ukryty,
      blocked: c.zablokowany,
      enrollments: c.zapisy,
      createdAt: c.utworzono,
    })),
  };
}
