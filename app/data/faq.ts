export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  link?: { href: string; label: string };
}

/** Pytania wyświetlane dookoła kury (6 sztuk, rozmieszczone 3 + 3). */
export const mainFaq: FaqItem[] = [
  {
    id: 'czym-jest',
    question: 'Czym jest Kursiwo?',
    answer:
      'To dojo wiedzy w internecie: platforma z kursami, na której rozwijasz pasje i zdobywasz nowe umiejętności. Bez miecza, za to z ciekawością. Kursy są darmowe.',
  },
  {
    id: 'jak-znalezc',
    question: 'Jak znaleźć interesujący mnie kurs?',
    answer:
      'Wejdź do katalogu kursów, przeglądaj karty, wpisz coś w wyszukiwarkę albo wybierz kategorię. Dobry kurs sam nie wskoczy na ekran, ale my go przygotowaliśmy do znalezienia.',
    link: { href: '/kursy', label: 'Idź do katalogu kursów' },
  },
  {
    id: 'wrocic-pozniej',
    question: 'Czy mogę wrócić do kursu później?',
    answer:
      'Tak. Gdy jesteś zalogowany i zapisany na kurs, zapamiętujemy, które lekcje ukończyłeś i które testy zaliczyłeś. W „Moich kursach” klikasz „Kontynuuj naukę” i wracasz dokładnie tam, gdzie skończyłeś.',
    link: { href: '/moje-kursy', label: 'Przejdź do Moich kursów' },
  },
  {
    id: 'zapis',
    question: 'Jak zapisać się na kurs?',
    answer:
      'Załóż konto (albo się zaloguj), wejdź na stronę kursu i kliknij „Zapisz się na kurs”. Kurs pojawi się w „Moich kursach”, a po ukończeniu wszystkich lekcji i zaliczeniu testów dostaniesz certyfikat.',
    link: { href: '/kursy', label: 'Wybierz kurs' },
  },
  {
    id: 'kto',
    question: 'Kto stoi za Kursiwo?',
    answer:
      'Zespół twórców, którzy wolą dokumentację od machania mieczem na oślep. Szczegóły znajdziesz w zakładce „O nas”.',
    link: { href: '/o-nas', label: 'Poznaj zespół' },
  },
  {
    id: 'problem',
    question: 'Co zrobić, gdy mam problem?',
    answer:
      'Oficjalnego kanału kontaktu jeszcze nie otworzyliśmy, więc nie będziemy udawać, że jest inaczej. Gdy się pojawi, znajdziesz go na stronie. Do tego czasu: oddech, herbata, odświeżenie strony.',
  },
];

/** Dodatkowe pytania, pokazywane niżej w rozwijanej liście. */
export const extraFaq: FaqItem[] = [
  {
    id: 'darmowe',
    question: 'Czy kursy naprawdę są darmowe?',
    answer:
      'Tak. Strona główna mówi jasno: wszystkie kursy są bezpłatne i bez ukrytych kosztów. Katana nie ma ukrytego ostrza.',
  },
  {
    id: 'telefon',
    question: 'Czy Kursiwo działa na telefonie?',
    answer:
      'Tak, strona dopasowuje się do telefonu, tabletu i komputera. Nawet samuraj ma smartfon w rękawie.',
  },
  {
    id: 'logowanie',
    question: 'Czy muszę mieć konto?',
    answer:
      'Tak. Załóż konto ucznia, żeby zapisywać się na kursy i zbierać certyfikaty, albo konto nauczyciela, żeby tworzyć własne kursy.',
    link: { href: '/logowanie', label: 'Zaloguj się' },
  },
];
