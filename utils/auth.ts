import { cache } from 'react';
import { createClient } from '@/utils/supabase/server';
import { ROLES, type Role } from '@/app/data/constants';

export interface CurrentProfile {
  id: string;
  email: string;
  name: string;
  role: Role;
}

/**
 * Aktualnie zalogowany użytkownik wraz z profilem z tabeli `profile`.
 * Zwraca null dla niezalogowanych oraz dla zablokowanych kont.
 * `cache` sprawia, że w obrębie jednego żądania zapytanie wykona się tylko raz.
 */
export const getCurrentProfile = cache(async (): Promise<CurrentProfile | null> => {
  const supabase = await createClient();
  // Weryfikacja tokenu lokalnie (bez dodatkowego zapytania do Supabase Auth).
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims?.sub) return null;
  const user = {
    id: claims.sub,
    email: typeof claims.email === 'string' ? claims.email : undefined,
    user_metadata: claims.user_metadata,
  };

  const { data } = await supabase
    .from('profile')
    .select('imie_nazwisko, rola, zablokowany')
    .eq('id', user.id)
    .maybeSingle();

  if (data?.zablokowany) return null;

  const meta = (user.user_metadata ?? {}) as { imie_nazwisko?: string };
  const role: Role =
    data?.rola === ROLES.admin ? ROLES.admin : data?.rola === ROLES.teacher ? ROLES.teacher : ROLES.student;

  return {
    id: user.id,
    email: user.email ?? '',
    name: data?.imie_nazwisko || meta.imie_nazwisko || user.email || 'Użytkownik',
    role,
  };
});
