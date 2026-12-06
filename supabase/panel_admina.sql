-- =====================================================================
--  Kursiwo – panel administratora
--  Uruchom raz w Supabase → SQL Editor. Można uruchamiać ponownie.
--
--  Po uruchomieniu nadaj sobie rolę admina (Table Editor → profile →
--  kolumna `rola` = admin) albo w SQL Editor:
--    update public.profile set rola = 'admin' where id = '<twoje id z Authentication → Users>';
--
--  Zabezpieczenia (działają w bazie, więc nie da się ich obejść z przeglądarki):
--   • nowe konto nigdy nie dostaje roli admin (nawet gdy ktoś poda ją przy rejestracji),
--   • roli i blokady konta nie zmieni nikt poza adminem,
--   • zablokowany kurs jest zawsze ukryty i nauczyciel nie może go opublikować,
--   • każda funkcja admin_* sprawdza, czy wywołuje ją administrator.
-- =====================================================================


-- ---------- 1. rola „admin” ----------
do $$
declare
  c record;
  v_typtype "char";
  v_typname text;
begin
  select t.typtype, t.typname into v_typtype, v_typname
  from pg_attribute a join pg_type t on t.oid = a.atttypid
  where a.attrelid = 'public.profile'::regclass and a.attname = 'rola';

  if v_typtype = 'e' then
    -- rola jako typ wyliczeniowy
    execute format('alter type %I add value if not exists %L', v_typname, 'admin');
  else
    -- rola jako tekst z ograniczeniem CHECK – podmieniamy ograniczenie
    for c in
      select conname from pg_constraint
      where conrelid = 'public.profile'::regclass and contype = 'c'
        and pg_get_constraintdef(oid) ilike '%rola%'
    loop
      execute format('alter table public.profile drop constraint %I', c.conname);
    end loop;
    alter table public.profile
      add constraint profile_rola_check check (rola in ('uczen', 'nauczyciel', 'admin'));
  end if;
end $$;


-- ---------- 2. blokada kursu ----------
alter table public.kursy add column if not exists zablokowany boolean not null default false;


-- ---------- 3. czy zalogowany użytkownik jest adminem ----------
create or replace function public.jest_adminem()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profile
    where id = auth.uid() and rola::text = 'admin' and not coalesce(zablokowany, false)
  );
$$;


-- ---------- 4. ochrona roli i blokady konta ----------
create or replace function public.chron_role_profilu()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    -- nowe konta nie mogą być adminami (rola z formularza rejestracji jest w rękach użytkownika)
    if new.rola::text = 'admin' then
      new.rola := 'uczen';
    end if;
    return new;
  end if;

  -- auth.uid() jest pusty w SQL Editorze / Table Editorze Supabase – tam zmiany są dozwolone
  if auth.uid() is not null and not public.jest_adminem() then
    if new.rola is distinct from old.rola or new.zablokowany is distinct from old.zablokowany then
      raise exception 'Tylko administrator może zmieniać rolę i blokadę konta.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists chron_role_profilu on public.profile;
create trigger chron_role_profilu
  before insert or update on public.profile
  for each row execute function public.chron_role_profilu();


-- ---------- 5. ochrona blokady kursu ----------
create or replace function public.chron_blokady_kursu()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.jest_adminem() then
    if tg_op = 'INSERT' then
      new.zablokowany := false;
    elsif new.zablokowany is distinct from old.zablokowany then
      raise exception 'Tylko administrator może blokować i odblokowywać kursy.';
    end if;
  end if;

  -- zablokowany kurs zawsze pozostaje ukryty
  if new.zablokowany then
    new.ukryty := true;
  end if;
  return new;
end;
$$;

drop trigger if exists chron_blokady_kursu on public.kursy;
create trigger chron_blokady_kursu
  before insert or update on public.kursy
  for each row execute function public.chron_blokady_kursu();


-- ---------- 6. statystyki ----------
create or replace function public.admin_statystyki()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.jest_adminem() then
    raise exception 'Brak uprawnień administratora.';
  end if;

  return jsonb_build_object(
    'uzytkownicy', (select count(*) from profile),
    'uczniowie', (select count(*) from profile where rola::text = 'uczen'),
    'nauczyciele', (select count(*) from profile where rola::text = 'nauczyciel'),
    'admini', (select count(*) from profile where rola::text = 'admin'),
    'zablokowani', (select count(*) from profile where zablokowany),
    'kursy', (select count(*) from kursy),
    'opublikowane', (select count(*) from kursy where not ukryty),
    'zablokowane_kursy', (select count(*) from kursy where zablokowany),
    'zapisy', (select count(*) from zapisy),
    'certyfikaty', (select count(*) from certyfikaty)
  );
end;
$$;


-- ---------- 7. użytkownicy ----------
create or replace function public.admin_uzytkownicy()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.jest_adminem() then
    raise exception 'Brak uprawnień administratora.';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id,
      'imie_nazwisko', coalesce(p.imie_nazwisko, ''),
      'email', coalesce(u.email, ''),
      'rola', p.rola::text,
      'zablokowany', coalesce(p.zablokowany, false),
      'utworzono', p.utworzono,
      'ostatnie_logowanie', u.last_sign_in_at,
      'kursy', (select count(*) from kursy k where k.nauczyciel_id = p.id),
      'zapisy', (select count(*) from zapisy z where z.uczen_id = p.id)
    ) order by p.utworzono desc)
    from profile p
    left join auth.users u on u.id = p.id
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_zapisz_uzytkownika(
  p_id uuid,
  p_imie text,
  p_rola text,
  p_zablokowany boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_zmienione int;
begin
  if not public.jest_adminem() then
    raise exception 'Brak uprawnień administratora.';
  end if;
  if p_rola not in ('uczen', 'nauczyciel', 'admin') then
    raise exception 'Nieznana rola: %', p_rola;
  end if;
  if p_id = auth.uid() and (p_rola <> 'admin' or p_zablokowany) then
    raise exception 'Nie możesz odebrać sobie uprawnień administratora ani zablokować własnego konta.';
  end if;
  if length(trim(coalesce(p_imie, ''))) = 0 then
    raise exception 'Imię i nazwisko nie może być puste.';
  end if;

  -- %L zamiast zmiennej: działa niezależnie od tego, czy `rola` jest tekstem, czy typem wyliczeniowym
  execute format(
    'update public.profile set imie_nazwisko = %L, rola = %L, zablokowany = %L where id = %L',
    trim(p_imie), p_rola, coalesce(p_zablokowany, false), p_id
  );
  get diagnostics v_zmienione = row_count;
  if v_zmienione = 0 then
    raise exception 'Nie znaleziono użytkownika.';
  end if;
end;
$$;


-- ---------- 8. usuwanie kursu (wewnętrzne – całe drzewo danych) ----------
create or replace function public._usun_kurs_calkowicie(p_kurs_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from postep_lekcji where lekcja_id in (
    select l.id from lekcje l join moduly m on m.id = l.modul_id where m.kurs_id = p_kurs_id);
  delete from tresci_lekcji where lekcja_id in (
    select l.id from lekcje l join moduly m on m.id = l.modul_id where m.kurs_id = p_kurs_id);
  delete from odpowiedzi_testu where pytanie_id in (
    select q.id from pytania_testu q join testy t on t.id = q.test_id join moduly m on m.id = t.modul_id
    where m.kurs_id = p_kurs_id);
  delete from pytania_testu where test_id in (
    select t.id from testy t join moduly m on m.id = t.modul_id where m.kurs_id = p_kurs_id);
  delete from proby_testu where test_id in (
    select t.id from testy t join moduly m on m.id = t.modul_id where m.kurs_id = p_kurs_id);
  delete from testy where modul_id in (select id from moduly where kurs_id = p_kurs_id);
  delete from lekcje where modul_id in (select id from moduly where kurs_id = p_kurs_id);
  delete from moduly where kurs_id = p_kurs_id;
  delete from zapisy where kurs_id = p_kurs_id;
  -- wydane certyfikaty zostają (mają zapisany tytuł kursu i nazwiska), tracą tylko powiązanie z kursem
  update certyfikaty set kurs_id = null where kurs_id = p_kurs_id;
  delete from kursy where id = p_kurs_id;
end;
$$;


-- ---------- 9. usuwanie użytkownika ----------
create or replace function public.admin_usun_uzytkownika(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  k record;
begin
  if not public.jest_adminem() then
    raise exception 'Brak uprawnień administratora.';
  end if;
  if p_id = auth.uid() then
    raise exception 'Nie możesz usunąć własnego konta z panelu administratora.';
  end if;

  -- kursy prowadzone przez tego użytkownika
  for k in select id from public.kursy where nauczyciel_id = p_id loop
    perform public._usun_kurs_calkowicie(k.id);
  end loop;

  -- jego nauka
  delete from public.postep_lekcji where uczen_id = p_id;
  delete from public.proby_testu where uczen_id = p_id;
  delete from public.zapisy where uczen_id = p_id;
  delete from public.certyfikaty where uczen_id = p_id;

  -- profil i konto logowania
  delete from public.profile where id = p_id;
  delete from auth.users where id = p_id;
end;
$$;


-- ---------- 10. kursy ----------
create or replace function public.admin_kursy()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.jest_adminem() then
    raise exception 'Brak uprawnień administratora.';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', k.id,
      'tytul', k.tytul,
      'autor', coalesce(p.imie_nazwisko, 'Nauczyciel'),
      'nauczyciel_id', k.nauczyciel_id,
      'kategoria', coalesce(c.nazwa, 'Inne'),
      'miniaturka_url', coalesce(k.miniaturka_url, ''),
      'ukryty', k.ukryty,
      'zablokowany', k.zablokowany,
      'zapisy', (select count(*) from zapisy z where z.kurs_id = k.id),
      'utworzono', k.utworzono
    ) order by k.utworzono desc)
    from kursy k
    left join profile p on p.id = k.nauczyciel_id
    left join kategorie c on c.id = k.kategoria_id
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_zablokuj_kurs(p_kurs_id bigint, p_zablokowany boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.jest_adminem() then
    raise exception 'Brak uprawnień administratora.';
  end if;

  -- po odblokowaniu kurs zostaje ukryty – autor sam zdecyduje, kiedy go opublikować
  update kursy set zablokowany = p_zablokowany where id = p_kurs_id;
  if not found then
    raise exception 'Nie znaleziono kursu.';
  end if;
end;
$$;

create or replace function public.admin_usun_kurs(p_kurs_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.jest_adminem() then
    raise exception 'Brak uprawnień administratora.';
  end if;
  perform public._usun_kurs_calkowicie(p_kurs_id);
end;
$$;


-- ---------- 11. uprawnienia do wywołania ----------
revoke all on function public._usun_kurs_calkowicie(bigint) from public, anon, authenticated;
revoke all on function public.chron_role_profilu() from public, anon, authenticated;
revoke all on function public.chron_blokady_kursu() from public, anon, authenticated;

revoke all on function public.jest_adminem() from public, anon;
revoke all on function public.admin_statystyki() from public, anon;
revoke all on function public.admin_uzytkownicy() from public, anon;
revoke all on function public.admin_zapisz_uzytkownika(uuid, text, text, boolean) from public, anon;
revoke all on function public.admin_usun_uzytkownika(uuid) from public, anon;
revoke all on function public.admin_kursy() from public, anon;
revoke all on function public.admin_zablokuj_kurs(bigint, boolean) from public, anon;
revoke all on function public.admin_usun_kurs(bigint) from public, anon;

grant execute on function public.jest_adminem() to authenticated;
grant execute on function public.admin_statystyki() to authenticated;
grant execute on function public.admin_uzytkownicy() to authenticated;
grant execute on function public.admin_zapisz_uzytkownika(uuid, text, text, boolean) to authenticated;
grant execute on function public.admin_usun_uzytkownika(uuid) to authenticated;
grant execute on function public.admin_kursy() to authenticated;
grant execute on function public.admin_zablokuj_kurs(bigint, boolean) to authenticated;
grant execute on function public.admin_usun_kurs(bigint) to authenticated;
