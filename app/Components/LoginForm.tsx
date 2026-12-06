'use client';

import { useId, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Info, LogIn } from 'lucide-react';

interface LoginCredentials {
  email: string;
  password: string;
}

type LoginResult = { ok: true } | { ok: false; reason: 'unavailable' | 'invalid' };

/**
 * Miejsce na przyszłą integrację z uwierzytelnianiem.
 * Na razie logowanie NIE jest dostępne – funkcja nic nie wysyła i nie tworzy sesji.
 * Po podłączeniu backendu wystarczy podmienić jej treść (np. wywołanie API / Server Action).
 */
async function submitLogin(credentials: LoginCredentials): Promise<LoginResult> {
  void credentials;
  return { ok: false, reason: 'unavailable' };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputBase =
  'w-full px-4 py-3 bg-stone-100 border rounded-xl text-sm text-stone-900 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all';

export default function LoginForm() {
  const uid = useId();
  const emailId = `${uid}-email`;
  const passwordId = `${uid}-password`;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = 'Podaj adres e-mail.';
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Podaj poprawny adres e-mail, np. imie@domena.pl.';
    if (!password) next.password = 'Podaj hasło.';
    return next;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = nextErrors.email ? emailId : passwordId;
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setSubmitting(true);
    const result = await submitLogin({ email: email.trim(), password });
    setSubmitting(false);

    if (!result.ok) {
      setNotice(
        result.reason === 'unavailable'
          ? 'Logowanie nie jest jeszcze dostępne. Konta użytkowników są dopiero w przygotowaniu.'
          : 'Nie udało się zalogować.',
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor={emailId} className="block text-sm font-bold text-stone-800 mb-1.5">
          Adres e-mail
        </label>
        <input
          id={emailId}
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="imie@domena.pl"
          aria-invalid={errors.email ? 'true' : undefined}
          aria-describedby={errors.email ? `${emailId}-error` : undefined}
          className={`${inputBase} ${errors.email ? 'border-red-600' : 'border-stone-300'}`}
        />
        {errors.email && (
          <p id={`${emailId}-error`} className="mt-1.5 text-sm font-medium text-red-700">
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor={passwordId} className="block text-sm font-bold text-stone-800">
            Hasło
          </label>
          {/* Tylko element interfejsu – odzyskiwanie hasła nie istnieje */}
          <button
            type="button"
            onClick={() => setNotice('Odzyskiwanie hasła nie jest jeszcze dostępne.')}
            className="text-sm font-bold text-stone-700 hover:text-red-600 transition-colors focus:outline-none focus-visible:underline"
          >
            Nie pamiętasz hasła?
          </button>
        </div>
        <div className="relative">
          <input
            id={passwordId}
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Twoje hasło"
            aria-invalid={errors.password ? 'true' : undefined}
            aria-describedby={errors.password ? `${passwordId}-error` : undefined}
            className={`${inputBase} pr-12 ${errors.password ? 'border-red-600' : 'border-stone-300'}`}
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
        {errors.password && (
          <p id={`${passwordId}-error`} className="mt-1.5 text-sm font-medium text-red-700">
            {errors.password}
          </p>
        )}
      </div>

      <div role="status" aria-live="polite">
        {notice && (
          <p className="flex items-start gap-2 rounded-xl border border-stone-300 bg-stone-100 px-4 py-3 text-sm text-stone-800">
            <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center space-x-3 bg-red-600 hover:bg-red-700 disabled:opacity-70 text-white text-base font-semibold px-8 py-3.5 rounded-full transition-all shadow-md hover:shadow-lg active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
      >
        <LogIn className="w-5 h-5" aria-hidden="true" />
        <span>Zaloguj się</span>
      </button>

      {/* Miejsce na przyszłą rejestrację – strona rejestracji jeszcze nie istnieje */}
      <p className="text-center text-sm text-stone-700">
        Nie masz konta?{' '}
        <span className="font-bold text-stone-900">Rejestracja już wkrótce.</span>
      </p>
    </form>
  );
}
