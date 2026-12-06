'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronDown, LogOut, Presentation, ShieldCheck } from 'lucide-react';
import { signOut } from '../auth/actions';
import { ROLES, ROLE_NAMES, type Role } from '../data/constants';

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

const itemClass =
  'flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100 hover:text-red-600 transition-colors focus:outline-none focus-visible:bg-stone-100';

/** Menu zalogowanego użytkownika (zastępuje przycisk „Zaloguj” w nagłówku). */
export default function UserMenu({ name, role }: { name: string; role: Role }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full border border-stone-300 bg-[#f9f8f3] py-1 pl-1 pr-3 hover:bg-stone-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
          {initials(name)}
        </span>
        <span className="hidden sm:block max-w-[9rem] truncate text-sm font-bold text-stone-800">{name}</span>
        <ChevronDown className="h-4 w-4 text-stone-500" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-stone-200 bg-[#f9f8f3] shadow-lg"
        >
          <div className="border-b border-stone-200 px-4 py-3">
            <p className="truncate text-sm font-bold text-stone-900">{name}</p>
            <p className="text-xs font-semibold text-stone-500">
              {ROLE_NAMES[role]}
            </p>
          </div>

          {role === ROLES.admin && (
            <Link href="/panel-admina" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Panel admina
            </Link>
          )}
          {role === ROLES.teacher && (
            <Link href="/panel-nauczyciela" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
              <Presentation className="h-4 w-4" aria-hidden="true" />
              Panel nauczyciela
            </Link>
          )}
          <Link href="/moje-kursy" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            Moje kursy
          </Link>

          <form action={signOut} className="border-t border-stone-200">
            <button type="submit" role="menuitem" className={itemClass}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Wyloguj się
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
