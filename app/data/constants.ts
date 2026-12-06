/** Wartości kolumn tekstowych z bazy – w jednym miejscu, żeby łatwo je zmienić. */
export const ROLES = { student: 'uczen', teacher: 'nauczyciel', admin: 'admin' } as const;
export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  uczen: 'ucznia',
  nauczyciel: 'nauczyciela',
  admin: 'administratora',
};

/** Nazwy ról wyświetlane w interfejsie. */
export const ROLE_NAMES: Record<Role, string> = {
  uczen: 'Uczeń',
  nauczyciel: 'Nauczyciel',
  admin: 'Administrator',
};

/** Wartość kolumny `zapisy.status` dla aktywnego zapisu. */
export const ENROLLMENT_ACTIVE = 'aktywny';
/** Status ustawiany automatycznie, gdy uczeń ukończy wszystkie lekcje i zaliczy testy modułów. */
export const ENROLLMENT_COMPLETED = 'ukonczony';

/** Bucket w Supabase Storage na pliki kursów (musi istnieć i być publiczny – patrz supabase/setup.sql). */
export const STORAGE_BUCKET = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || 'kursiwo';

/** Limity wysyłanych plików (darmowy plan Supabase pozwala na maks. 50 MB na plik). */
export const UPLOAD_LIMITS_MB = { image: 5, video: 50, file: 20 } as const;

/** Domyślny próg zaliczenia testu modułu (w procentach). */
export const DEFAULT_PASS_THRESHOLD = 70;
export const MIN_ANSWERS = 2;
export const MAX_ANSWERS = 6;

/** Dozwolone wartości `tresci_lekcji.typ`. `tekst` używa kolumny `tresc`, pozostałe `url`. */
export const CONTENT_TYPES = [
  { value: 'tekst', label: 'Tekst' },
  { value: 'wideo', label: 'Film (plik lub link, np. YouTube)' },
  { value: 'obraz', label: 'Zdjęcie / obraz (plik lub link)' },
  { value: 'plik', label: 'Plik do pobrania (plik lub link)' },
  { value: 'link', label: 'Link zewnętrzny' },
] as const;
export type ContentType = (typeof CONTENT_TYPES)[number]['value'];
