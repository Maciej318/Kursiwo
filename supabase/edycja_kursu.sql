-- =====================================================================
--  Kursiwo – edycja kursu (moduły, lekcje, treści, testy)
--  Uruchom raz w Supabase → SQL Editor. Można uruchamiać ponownie.
--
--  pobierz_kurs_do_edycji(kurs) – cała struktura kursu dla jego autora
--  edytuj_kurs(kurs, dane)      – zapis zmian w jednej transakcji
--
--  Moduły i lekcje przesłane z `id` są aktualizowane (zostaje postęp uczniów),
--  bez `id` – dodawane, a te, których zabrakło w danych – usuwane.
--  Pytania testu są podmieniane tylko wtedy, gdy faktycznie się zmieniły.
-- =====================================================================

create or replace function public.pobierz_kurs_do_edycji(p_kurs_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  k kursy%rowtype;
begin
  select * into k from kursy where id = p_kurs_id;
  if not found or k.nauczyciel_id is distinct from auth.uid() then
    return null;
  end if;

  return jsonb_build_object(
    'tytul', k.tytul,
    'opis', coalesce(k.opis, ''),
    'kategoria_id', k.kategoria_id,
    'miniaturka_url', coalesce(k.miniaturka_url, ''),
    'ukryty', k.ukryty,
    'moduly', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id,
        'tytul', m.tytul,
        'lekcje', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', l.id,
            'tytul', l.tytul,
            'tresci', coalesce((
              select jsonb_agg(jsonb_build_object(
                'typ', t.typ,
                'tresc', coalesce(t.tresc, ''),
                'url', coalesce(t.url, '')
              ) order by t.pozycja, t.id)
              from tresci_lekcji t where t.lekcja_id = l.id
            ), '[]'::jsonb)
          ) order by l.pozycja, l.id)
          from lekcje l where l.modul_id = m.id
        ), '[]'::jsonb),
        'test', (
          select jsonb_build_object(
            'prog', ts.prog_zaliczenia,
            'pytania', coalesce((
              select jsonb_agg(jsonb_build_object(
                'tresc', q.tresc,
                'odpowiedzi', coalesce((
                  select jsonb_agg(jsonb_build_object('tresc', a.tresc, 'poprawna', a.poprawna) order by a.pozycja, a.id)
                  from odpowiedzi_testu a where a.pytanie_id = q.id
                ), '[]'::jsonb)
              ) order by q.pozycja, q.id)
              from pytania_testu q where q.test_id = ts.id
            ), '[]'::jsonb)
          )
          from testy ts where ts.modul_id = m.id
          order by ts.id
          limit 1
        )
      ) order by m.pozycja, m.id)
      from moduly m where m.kurs_id = k.id
    ), '[]'::jsonb)
  );
end;
$$;


create or replace function public.edytuj_kurs(p_kurs_id bigint, p jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  r_m record; r_l record; r_c record; r_q record; r_a record;
  v_modul_id bigint;
  v_lekcja_id bigint;
  v_test_id bigint;
  v_pytanie_id bigint;
  v_obecne_pytania jsonb;
  v_zachowane_lekcje bigint[];
  v_moduly_po_zapisie bigint[] := '{}';
  v_usuwane_lekcje bigint[];
begin
  select nauczyciel_id into v_owner from kursy where id = p_kurs_id for update;
  if v_owner is null or v_owner is distinct from auth.uid() then
    raise exception 'Nie masz uprawnień do edycji tego kursu.';
  end if;

  -- 1. dane kursu
  update kursy set
    tytul = p->>'tytul',
    opis = coalesce(p->>'opis', ''),
    kategoria_id = nullif(p->>'kategoria_id', '')::bigint,
    miniaturka_url = coalesce(p->>'miniaturka_url', ''),
    ukryty = coalesce((p->>'ukryty')::boolean, ukryty)
  where id = p_kurs_id;

  -- 2. usuń lekcje, których nie ma już w danych (razem z treściami i postępem)
  select coalesce(array_agg((y->>'id')::bigint), '{}') into v_zachowane_lekcje
  from jsonb_array_elements(coalesce(p->'moduly', '[]'::jsonb)) x,
       jsonb_array_elements(coalesce(x->'lekcje', '[]'::jsonb)) y
  where (y->>'id') is not null;

  select coalesce(array_agg(l.id), '{}') into v_usuwane_lekcje
  from lekcje l join moduly m on m.id = l.modul_id
  where m.kurs_id = p_kurs_id and not (l.id = any(v_zachowane_lekcje));

  delete from postep_lekcji where lekcja_id = any(v_usuwane_lekcje);
  delete from tresci_lekcji where lekcja_id = any(v_usuwane_lekcje);
  delete from lekcje where id = any(v_usuwane_lekcje);

  -- 3. moduły po kolei
  for r_m in
    select value as v, ordinality as n
    from jsonb_array_elements(coalesce(p->'moduly', '[]'::jsonb)) with ordinality
  loop
    v_modul_id := null;
    if (r_m.v->>'id') is not null then
      update moduly set tytul = r_m.v->>'tytul', pozycja = r_m.n
      where id = (r_m.v->>'id')::bigint and kurs_id = p_kurs_id
      returning id into v_modul_id;
    end if;
    if v_modul_id is null then
      insert into moduly (kurs_id, tytul, pozycja)
      values (p_kurs_id, r_m.v->>'tytul', r_m.n)
      returning id into v_modul_id;
    end if;
    v_moduly_po_zapisie := v_moduly_po_zapisie || v_modul_id;

    -- 3a. lekcje modułu (lekcja może też zostać przeniesiona z innego modułu tego kursu)
    for r_l in
      select value as v, ordinality as n
      from jsonb_array_elements(coalesce(r_m.v->'lekcje', '[]'::jsonb)) with ordinality
    loop
      v_lekcja_id := null;
      if (r_l.v->>'id') is not null then
        update lekcje set modul_id = v_modul_id, tytul = r_l.v->>'tytul', pozycja = r_l.n
        where id = (r_l.v->>'id')::bigint
          and modul_id in (select id from moduly where kurs_id = p_kurs_id)
        returning id into v_lekcja_id;
      end if;
      if v_lekcja_id is null then
        insert into lekcje (modul_id, tytul, pozycja)
        values (v_modul_id, r_l.v->>'tytul', r_l.n)
        returning id into v_lekcja_id;
      end if;

      -- treści lekcji zawsze zapisujemy od nowa (nie są powiązane z postępem)
      delete from tresci_lekcji where lekcja_id = v_lekcja_id;
      for r_c in
        select value as v, ordinality as n
        from jsonb_array_elements(coalesce(r_l.v->'tresci', '[]'::jsonb)) with ordinality
      loop
        insert into tresci_lekcji (lekcja_id, typ, tresc, url, pozycja)
        values (v_lekcja_id, r_c.v->>'typ', nullif(r_c.v->>'tresc', ''), nullif(r_c.v->>'url', ''), r_c.n);
      end loop;
    end loop;

    -- 3b. test modułu
    select id into v_test_id from testy where modul_id = v_modul_id order by id limit 1;

    if r_m.v->'test' is null or jsonb_typeof(r_m.v->'test') = 'null' then
      if v_test_id is not null then
        delete from odpowiedzi_testu where pytanie_id in (select id from pytania_testu where test_id = v_test_id);
        delete from pytania_testu where test_id = v_test_id;
        delete from proby_testu where test_id = v_test_id;
        delete from testy where id = v_test_id;
      end if;
    else
      if v_test_id is null then
        insert into testy (modul_id, tytul, prog_zaliczenia)
        values (v_modul_id, 'Test końcowy modułu', (r_m.v->'test'->>'prog')::int)
        returning id into v_test_id;
        v_obecne_pytania := null;
      else
        update testy set prog_zaliczenia = (r_m.v->'test'->>'prog')::int where id = v_test_id;
        select coalesce(jsonb_agg(jsonb_build_object(
          'tresc', q.tresc,
          'odpowiedzi', coalesce((
            select jsonb_agg(jsonb_build_object('tresc', a.tresc, 'poprawna', a.poprawna) order by a.pozycja, a.id)
            from odpowiedzi_testu a where a.pytanie_id = q.id
          ), '[]'::jsonb)
        ) order by q.pozycja, q.id), '[]'::jsonb)
        into v_obecne_pytania
        from pytania_testu q where q.test_id = v_test_id;
      end if;

      if v_obecne_pytania is distinct from coalesce(r_m.v->'test'->'pytania', '[]'::jsonb) then
        delete from odpowiedzi_testu where pytanie_id in (select id from pytania_testu where test_id = v_test_id);
        delete from pytania_testu where test_id = v_test_id;

        for r_q in
          select value as v, ordinality as n
          from jsonb_array_elements(coalesce(r_m.v->'test'->'pytania', '[]'::jsonb)) with ordinality
        loop
          insert into pytania_testu (test_id, tresc, pozycja)
          values (v_test_id, r_q.v->>'tresc', r_q.n)
          returning id into v_pytanie_id;

          for r_a in
            select value as v, ordinality as n
            from jsonb_array_elements(coalesce(r_q.v->'odpowiedzi', '[]'::jsonb)) with ordinality
          loop
            insert into odpowiedzi_testu (pytanie_id, tresc, poprawna, pozycja)
            values (v_pytanie_id, r_a.v->>'tresc', coalesce((r_a.v->>'poprawna')::boolean, false), r_a.n);
          end loop;
        end loop;
      end if;
    end if;
  end loop;

  -- 4. usuń moduły, których nie ma już w danych (razem z testami)
  delete from odpowiedzi_testu where pytanie_id in (
    select q.id from pytania_testu q join testy t on t.id = q.test_id join moduly m on m.id = t.modul_id
    where m.kurs_id = p_kurs_id and not (m.id = any(v_moduly_po_zapisie)));
  delete from pytania_testu where test_id in (
    select t.id from testy t join moduly m on m.id = t.modul_id
    where m.kurs_id = p_kurs_id and not (m.id = any(v_moduly_po_zapisie)));
  delete from proby_testu where test_id in (
    select t.id from testy t join moduly m on m.id = t.modul_id
    where m.kurs_id = p_kurs_id and not (m.id = any(v_moduly_po_zapisie)));
  delete from testy where modul_id in (
    select id from moduly where kurs_id = p_kurs_id and not (id = any(v_moduly_po_zapisie)));
  delete from moduly where kurs_id = p_kurs_id and not (id = any(v_moduly_po_zapisie));
end;
$$;

revoke all on function public.pobierz_kurs_do_edycji(bigint) from public, anon;
revoke all on function public.edytuj_kurs(bigint, jsonb) from public, anon;
grant execute on function public.pobierz_kurs_do_edycji(bigint) to authenticated;
grant execute on function public.edytuj_kurs(bigint, jsonb) to authenticated;
