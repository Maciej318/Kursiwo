'use client';

import { useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, GraduationCap, Info, LogIn, Presentation, UserPlus } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { ROLES, ROLE_LABELS, type Role } from '../data/constants';

type Mode = 'login' | 'register';

interface AuthFormProps {
  mode: Mode;
  initialRole?: Role;
  /** Lokalna ścieżka, na którą przenosimy po zalogowaniu (np. z chronionej strony). */
  next?: string | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

const inputBase =
  'w-full px-4 py-3 bg-stone-100 border rounded-xl text-sm text-stone-900 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all';

const roleOptions: { value: Role; title: string; text: string; icon: typeof GraduationCap }[] = [
  { value: ROLES.student, title: 'Uczeń', text: 'Chcę uczyć się z kursów', icon: GraduationCap },
  { value: ROLES.teacher, title: 'Nauczyciel', text: 'Chcę tworzyć kursy', icon: Presentation },
];

type Errors = Partial<Record<'name' | 'email' | 'password' | 'confirm', string>>;

/** Formularz logowania i rejestracji (Supabase Auth) z wyborem roli zgodnej z tabelą `profile`. */
export default function AuthForm({ mode, initialRole = ROLES.student, next }: AuthFormProps) {
  const router = useRouter();
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const isRegister = mode === 'register';

  const [role, setRole] = useState<Role>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const defaultTarget = role === ROLES.teacher ? '/panel-nauczyciela' : '/moje-kursy';
  const target = next || defaultTarget;

  function validate(): Errors {
    const e: Errors = {};
    if (isRegister && name.trim().length < 2) e.name = 'Podaj imię i nazwisko.';
    if (!email.trim()) e.email = 'Podaj adres e-mail.';
    else if (!EMAIL_PATTERN.test(email.trim())) e.email = 'Podaj poprawny adres e-mail, np. imie@domena.pl.';
    if (!password) e.password = 'Podaj hasło.';
    else if (isRegister && password.length < MIN_PASSWORD) e.password = `Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.`;
    if (isRegister && confirm !== password) e.confirm = 'Hasła nie są takie same.';
    return e;
  }

  async function handleSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setNotice(null);

    const found = validate();
    setErrors(found);
    const firstInvalid = (['name', 'email', 'password', 'confirm'] as const).find((f) => found[f]);
    if (firstInvalid) {
      document.getElementById(id(firstInvalid))?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { imie_nazwisko: name.trim(), rola: role },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(target)}`,
          },
        });

        if (error) {
          setNotice({
            type: 'error',
            text: /already|registered/i.test(error.message)
              ? 'Konto z tym adresem e-mail już istnieje. Spróbuj się zalogować.'
              : error.status === 429
                ? 'Za dużo prób rejestracji w krótkim czasie (limit wysyłki maili). Spróbuj ponownie za kilkadziesiąt minut.'
                : 'Nie udało się założyć konta. Spróbuj ponownie za chwilę.',
          });
          return;
        }
        // Supabase dla istniejącego adresu zwraca użytkownika bez tożsamości.
        if (data.user && data.user.identities?.length === 0) {
          setNotice({ type: 'error', text: 'Konto z tym adresem e-mail już istnieje. Spróbuj się zalogować.' });
          return;
        }
        if (data.session) {
          router.push(target);
          router.refresh();
        } else {
          setNotice({
            type: 'info',
            text: 'Konto utworzone! Wysłaliśmy wiadomość z linkiem potwierdzającym – kliknij go, aby dokończyć rejestrację.',
          });
        }
        return;
      }

      // Logowanie
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.user) {
        setNotice({
          type: 'error',
          text: /not confirmed/i.test(error?.message ?? '')
            ? 'Potwierdź adres e-mail – link znajdziesz w wiadomości, którą wysłaliśmy po rejestracji.'
            : error?.status === 429
              ? 'Za dużo prób logowania w krótkim czasie. Odczekaj chwilę i spróbuj ponownie.'
              : 'Nieprawidłowy adres e-mail lub hasło.',
        });
        return;
      }

      const { data: profile } = await supabase
        .from('profile')
        .select('rola, zablokowany')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile?.zablokowany) {
        await supabase.auth.signOut();
        setNotice({ type: 'error', text: 'To konto zostało zablokowane. Skontaktuj się z administracją.' });
        return;
      }
      // administrator loguje się niezależnie od wybranej zakładki (uczeń / nauczyciel)
      if (profile && profile.rola !== ROLES.admin && profile.rola !== role) {
        await supabase.auth.signOut();
        const actual: Role = profile.rola === ROLES.teacher ? ROLES.teacher : ROLES.student;
        setRole(actual);
        setNotice({
          type: 'error',
          text: `To jest konto ${ROLE_LABELS[actual]}. Wybraliśmy właściwą rolę – zaloguj się ponownie.`,
        });
        return;
      }

      router.push(profile?.rola === ROLES.admin && !next ? '/panel-admina' : target);
      router.refresh();
    } catch {
      setNotice({ type: 'error', text: 'Wystąpił błąd połączenia. Spróbuj ponownie.' });
    } finally {
      setSubmitting(false);
    }
  }

  const fieldError = (field: keyof Errors) =>
    errors[field] && (
      <p id={`${id(field)}-error`} className="mt-1.5 text-sm font-medium text-red-700">
        {errors[field]}
      </p>
    );

  const aria = (field: keyof Errors) => ({
    'aria-invalid': errors[field] ? ('true' as const) : undefined,
    'aria-describedby': errors[field] ? `${id(field)}-error` : undefined,
  });

  const border = (field: keyof Errors) => (errors[field] ? 'border-red-600' : 'border-stone-300');

  const otherHref = `${isRegister ? '/logowanie' : '/rejestracja'}?rola=${role}${next ? `&next=${encodeURIComponent(next)}` : ''}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <fieldset>
        <legend className="block text-sm font-bold text-stone-800 mb-2">
          {isRegister ? 'Kim jesteś w Kursiwo?' : 'Loguję się jako'}
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {roleOptions.map(({ value, title, text, icon: Icon }) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="role"
                value={value}
                checked={role === value}
                onChange={() => setRole(value)}
                className="peer sr-only"
              />
              <span className="flex h-full flex-col gap-1 rounded-xl border-2 border-stone-300 bg-stone-100 p-3.5 transition-all hover:border-stone-400 peer-checked:border-red-600 peer-checked:bg-red-50 peer-focus-visible:ring-2 peer-focus-visible:ring-red-500/50">
                <span className="flex items-center gap-2 font-extrabold text-stone-900">
                  <Icon className="h-5 w-5 text-red-600" aria-hidden="true" />
                  {title}
                </span>
                <span className="text-xs text-stone-600">{text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {isRegister && (
        <div>
          <label htmlFor={id('name')} className="block text-sm font-bold text-stone-800 mb-1.5">
            Imię i nazwisko
          </label>
          <input
            id={id('name')}
            type="text"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jan Kowalski"
            {...aria('name')}
            className={`${inputBase} ${border('name')}`}
          />
          {fieldError('name')}
        </div>
      )}

      <div>
        <label htmlFor={id('email')} className="block text-sm font-bold text-stone-800 mb-1.5">
          Adres e-mail
        </label>
        <input
          id={id('email')}
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="imie@domena.pl"
          {...aria('email')}
          className={`${inputBase} ${border('email')}`}
        />
        {fieldError('email')}
      </div>

      <div>
        <label htmlFor={id('password')} className="block text-sm font-bold text-stone-800 mb-1.5">
          Hasło
        </label>
        <div className="relative">
          <input
            id={id('password')}
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isRegister ? `Minimum ${MIN_PASSWORD} znaków` : 'Twoje hasło'}
            {...aria('password')}
            className={`${inputBase} pr-12 ${border('password')}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
            aria-pressed={showPassword}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full text-stone-600 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50"
          >
            {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
        {fieldError('password')}
      </div>

      {isRegister && (
        <div>
          <label htmlFor={id('confirm')} className="block text-sm font-bold text-stone-800 mb-1.5">
            Powtórz hasło
          </label>
          <input
            id={id('confirm')}
            type={showPassword ? 'text' : 'password'}
            name="confirm"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Powtórz hasło"
            {...aria('confirm')}
            className={`${inputBase} ${border('confirm')}`}
          />
          {fieldError('confirm')}
        </div>
      )}

      <div role="status" aria-live="polite">
        {notice && (
          <p
            className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
              notice.type === 'error'
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-stone-300 bg-stone-100 text-stone-800'
            }`}
          >
            <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{notice.text}</span>
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center space-x-3 bg-red-600 hover:bg-red-700 disabled:opacity-70 text-white text-base font-semibold px-8 py-3.5 rounded-full transition-all shadow-md hover:shadow-lg active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
      >
        {isRegister ? <UserPlus className="w-5 h-5" aria-hidden="true" /> : <LogIn className="w-5 h-5" aria-hidden="true" />}
        <span>{submitting ? 'Chwileczkę…' : isRegister ? 'Załóż konto' : 'Zaloguj się'}</span>
      </button>

      <p className="text-center text-sm text-stone-700">
        {isRegister ? 'Masz już konto?' : 'Nie masz konta?'}{' '}
        <Link href={otherHref} className="font-bold text-stone-900 hover:text-red-600 underline-offset-2 hover:underline">
          {isRegister ? 'Zaloguj się' : 'Załóż konto'}
        </Link>
      </p>
    </form>
  );
}
