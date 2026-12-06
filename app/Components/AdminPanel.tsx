'use client';

import { useMemo, useState, useTransition, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Check,
  Eye,
  Lock,
  Pencil,
  Search,
  SearchX,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { ROLE_NAMES, ROLES, type Role } from '../data/constants';
import type { AdminCourse, AdminUser } from '../data/admin';
import { deleteCourseAsAdmin, deleteUser, saveUser, setCourseBlocked } from '../panel-admina/actions';

const smallBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-700 transition-colors hover:border-red-600 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50';
const inputClass =
  'w-full px-3.5 py-2 bg-stone-100 border border-stone-300 rounded-xl text-sm text-stone-900 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all';
const chipBase =
  'px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50';

const roleBadge: Record<Role, string> = {
  uczen: 'bg-stone-200 text-stone-800',
  nauczyciel: 'bg-amber-100 text-amber-900',
  admin: 'bg-red-600 text-white',
};

function formatDate(value: string | null) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' });
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function Badge({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${className}`}>{children}</span>;
}

function SearchBox({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative w-full md:max-w-sm">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        className="w-full rounded-full border border-stone-300 bg-white/80 py-2.5 pl-9 pr-4 text-sm text-stone-800 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50"
      />
    </div>
  );
}

function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; count: number }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`${chipBase} ${
              active
                ? 'border-red-600 bg-red-600 text-white shadow-sm'
                : 'border-stone-300 bg-[#f9f8f3] text-stone-700 hover:border-red-600 hover:text-red-600'
            }`}
          >
            {o.label} <span className={active ? 'text-red-100' : 'text-stone-400'}>{o.count}</span>
          </button>
        );
      })}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-stone-200/60 bg-[#f9f8f3] px-6 py-10 text-center">
      <SearchX className="mb-2 h-8 w-8 text-stone-400" aria-hidden="true" />
      <p className="text-sm font-bold text-stone-600">{text}</p>
    </div>
  );
}

/* ============================== UŻYTKOWNICY ============================== */

type UserFilter = 'all' | Role | 'blocked';

function UserRow({ user, isSelf }: { user: AdminUser; isSelf: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState<Role>(user.role);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error ?? 'Operacja się nie udała.');
        return;
      }
      after?.();
      router.refresh();
    });
  }

  return (
    <li className={`rounded-2xl border bg-[#f9f8f3] p-4 shadow-sm transition-opacity ${user.blocked ? 'border-red-200' : 'border-stone-200/70'} ${pending ? 'opacity-60' : ''}`}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-black text-white ${
              user.blocked ? 'bg-stone-500' : user.role === ROLES.admin ? 'bg-stone-900' : 'bg-red-600'
            }`}
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate font-extrabold text-stone-900">{user.name}</p>
              {isSelf && <Badge className="bg-stone-900 text-white">To Ty</Badge>}
              <Badge className={roleBadge[user.role]}>{ROLE_NAMES[user.role]}</Badge>
              {user.blocked && <Badge className="bg-red-100 text-red-800">Zablokowany</Badge>}
            </div>
            <p className="truncate text-sm text-stone-600">{user.email || 'brak e-maila'}</p>
            <p className="mt-0.5 text-xs font-semibold text-stone-500">
              Dołączył: {formatDate(user.createdAt)} · Ostatnie logowanie: {formatDate(user.lastSignInAt)} ·{' '}
              {user.role === ROLES.teacher ? `Kursy: ${user.coursesCount}` : `Zapisy: ${user.enrollmentsCount}`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap lg:justify-end">
          <button type="button" className={smallBtn} disabled={pending} onClick={() => setEditing((v) => !v)}>
            {editing ? <X className="h-3.5 w-3.5" aria-hidden="true" /> : <Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
            {editing ? 'Zamknij' : 'Edytuj'}
          </button>
          <button
            type="button"
            className={smallBtn}
            disabled={pending || isSelf}
            title={isSelf ? 'Nie możesz zablokować własnego konta' : undefined}
            onClick={() => {
              const msg = user.blocked
                ? `Odblokować konto ${user.name}?`
                : `Zablokować konto ${user.name}? Ta osoba nie będzie mogła się zalogować.`;
              if (!window.confirm(msg)) return;
              run(() => saveUser(user.id, { name: user.name, role: user.role, blocked: !user.blocked }));
            }}
          >
            {user.blocked ? <Unlock className="h-3.5 w-3.5" aria-hidden="true" /> : <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
            {user.blocked ? 'Odblokuj' : 'Zablokuj'}
          </button>
          <button
            type="button"
            className={`${smallBtn} hover:bg-red-50`}
            disabled={pending || isSelf}
            title={isSelf ? 'Nie możesz usunąć własnego konta' : undefined}
            onClick={() => {
              const extra =
                user.coursesCount > 0 ? ` Razem z kontem zostanie usuniętych ${user.coursesCount} kursów tej osoby.` : '';
              if (
                !window.confirm(
                  `Trwale usunąć konto ${user.name} (${user.email})?${extra} Zniknie też postęp, zapisy i certyfikaty. Tej operacji nie można cofnąć.`,
                )
              )
                return;
              run(() => deleteUser(user.id));
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Usuń
          </button>
        </div>
      </div>

      {editing && (
        <form
          className="mt-4 grid gap-3 border-t border-stone-200 pt-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveUser(user.id, { name, role, blocked: user.blocked }), () => setEditing(false));
          }}
        >
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-stone-700">Imię i nazwisko</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-stone-700">Rola</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              disabled={isSelf}
              className={inputClass}
            >
              {([ROLES.student, ROLES.teacher, ROLES.admin] as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_NAMES[r]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-700 disabled:opacity-60"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Zapisz
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </li>
  );
}

function UsersSection({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<UserFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchesFilter = filter === 'all' || (filter === 'blocked' ? u.blocked : u.role === filter);
      const matchesQuery = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [users, query, filter]);

  const options: { value: UserFilter; label: string; count: number }[] = [
    { value: 'all', label: 'Wszyscy', count: users.length },
    { value: ROLES.student, label: 'Uczniowie', count: users.filter((u) => u.role === ROLES.student).length },
    { value: ROLES.teacher, label: 'Nauczyciele', count: users.filter((u) => u.role === ROLES.teacher).length },
    { value: ROLES.admin, label: 'Admini', count: users.filter((u) => u.role === ROLES.admin).length },
    { value: 'blocked', label: 'Zablokowani', count: users.filter((u) => u.blocked).length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <SearchBox id="admin-users-search" label="Szukaj po imieniu lub e-mailu…" value={query} onChange={setQuery} />
        <Chips options={options} value={filter} onChange={setFilter} label="Filtruj użytkowników" />
      </div>
      {filtered.length === 0 ? (
        <Empty text="Brak użytkowników pasujących do filtrów." />
      ) : (
        <ul className="space-y-3">
          {filtered.map((u) => (
            <UserRow key={u.id} user={u} isSelf={u.id === currentUserId} />
          ))}
        </ul>
      )}
    </div>
  );
}

/* ================================= KURSY ================================= */

type CourseFilter = 'all' | 'published' | 'hidden' | 'blocked';

function CourseRow({ course }: { course: AdminCourse }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error ?? 'Operacja się nie udała.');
        return;
      }
      router.refresh();
    });
  }

  return (
    <li className={`rounded-2xl border bg-[#f9f8f3] p-4 shadow-sm transition-opacity ${course.blocked ? 'border-red-200' : 'border-stone-200/70'} ${pending ? 'opacity-60' : ''}`}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#e9e0cf] ring-1 ring-stone-200">
            {course.imageSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={course.imageSrc} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center">
                <BookOpen className="h-5 w-5 text-red-600" aria-hidden="true" />
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate font-extrabold text-stone-900">{course.title}</p>
              {course.blocked ? (
                <Badge className="bg-red-100 text-red-800">Zablokowany</Badge>
              ) : course.hidden ? (
                <Badge className="bg-stone-800 text-white">Ukryty</Badge>
              ) : (
                <Badge className="bg-green-100 text-green-800">Opublikowany</Badge>
              )}
            </div>
            <p className="truncate text-sm text-stone-600">
              {course.author} · {course.category}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-stone-500">
              Utworzono: {formatDate(course.createdAt)} · Zapisanych: {course.enrollments}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap lg:justify-end">
          {!course.hidden && !course.blocked ? (
            <Link href={`/kursy/${course.id}`} className={smallBtn}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Zobacz
            </Link>
          ) : (
            <span className={`${smallBtn} pointer-events-none opacity-50`} aria-hidden="true">
              <Eye className="h-3.5 w-3.5" />
              Zobacz
            </span>
          )}
          <button
            type="button"
            className={smallBtn}
            disabled={pending}
            onClick={() => {
              const msg = course.blocked
                ? `Odblokować kurs „${course.title}”? Pozostanie ukryty – autor sam zdecyduje, kiedy go opublikować.`
                : `Zablokować kurs „${course.title}”? Zniknie z katalogu, a autor nie będzie mógł go opublikować.`;
              if (!window.confirm(msg)) return;
              run(() => setCourseBlocked(course.id, !course.blocked));
            }}
          >
            {course.blocked ? <Unlock className="h-3.5 w-3.5" aria-hidden="true" /> : <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
            {course.blocked ? 'Odblokuj' : 'Zablokuj'}
          </button>
          <button
            type="button"
            className={`${smallBtn} hover:bg-red-50`}
            disabled={pending}
            onClick={() => {
              if (
                !window.confirm(
                  `Trwale usunąć kurs „${course.title}”? Znikną moduły, lekcje, testy oraz postęp ${course.enrollments} zapisanych osób. Tej operacji nie można cofnąć.`,
                )
              )
                return;
              run(() => deleteCourseAsAdmin(course.id));
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Usuń
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </li>
  );
}

function CoursesSection({ courses }: { courses: AdminCourse[] }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CourseFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'blocked' && c.blocked) ||
        (filter === 'hidden' && c.hidden && !c.blocked) ||
        (filter === 'published' && !c.hidden && !c.blocked);
      const matchesQuery =
        !q || c.title.toLowerCase().includes(q) || c.author.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [courses, query, filter]);

  const options: { value: CourseFilter; label: string; count: number }[] = [
    { value: 'all', label: 'Wszystkie', count: courses.length },
    { value: 'published', label: 'Opublikowane', count: courses.filter((c) => !c.hidden && !c.blocked).length },
    { value: 'hidden', label: 'Ukryte', count: courses.filter((c) => c.hidden && !c.blocked).length },
    { value: 'blocked', label: 'Zablokowane', count: courses.filter((c) => c.blocked).length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <SearchBox id="admin-courses-search" label="Szukaj po tytule, autorze lub kategorii…" value={query} onChange={setQuery} />
        <Chips options={options} value={filter} onChange={setFilter} label="Filtruj kursy" />
      </div>
      {filtered.length === 0 ? (
        <Empty text="Brak kursów pasujących do filtrów." />
      ) : (
        <ul className="space-y-3">
          {filtered.map((c) => (
            <CourseRow key={c.id} course={c} />
          ))}
        </ul>
      )}
    </div>
  );
}

/* ================================ ZAKŁADKI ================================ */

export default function AdminPanel({
  users,
  courses,
  currentUserId,
}: {
  users: AdminUser[];
  courses: AdminCourse[];
  currentUserId: string;
}) {
  const [tab, setTab] = useState<'users' | 'courses'>('users');
  const tabs = [
    { id: 'users' as const, label: 'Użytkownicy', icon: Users, count: users.length },
    { id: 'courses' as const, label: 'Kursy', icon: BookOpen, count: courses.length },
  ];

  return (
    <section aria-label="Zarządzanie" className="space-y-5">
      <div role="tablist" aria-label="Sekcje panelu" className="inline-flex w-full rounded-full border border-stone-300 bg-white/70 p-1 sm:w-auto">
        {tabs.map(({ id, label, icon: Icon, count }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${id}`}
              id={`tab-${id}`}
              onClick={() => setTab(id)}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition-colors sm:flex-none ${
                active ? 'bg-red-600 text-white shadow-sm' : 'text-stone-700 hover:text-red-600'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
              <span className={`text-xs ${active ? 'text-red-100' : 'text-stone-400'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'users' ? <UsersSection users={users} currentUserId={currentUserId} /> : <CoursesSection courses={courses} />}
      </div>
    </section>
  );
}
