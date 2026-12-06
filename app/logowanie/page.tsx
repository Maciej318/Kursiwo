import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentProfile } from '@/utils/auth';
import { safeNext } from '@/utils/safeNext';
import AuthForm from '../Components/AuthForm';
import AuthShell from '../Components/AuthShell';
import { ROLES } from '../data/constants';

export const metadata: Metadata = {
  title: 'Logowanie – Kursiwo',
  description: 'Zaloguj się do Kursiwo.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ rola?: string; next?: string; blad?: string }>;
}) {
  const { rola, next, blad } = await searchParams;
  const safe = next ? safeNext(next, '') : '';

  if (await getCurrentProfile()) redirect(safe || '/');

  return (
    <AuthShell
      title="Logowanie"
      description="Wybierz swoją rolę, podaj e-mail i hasło, aby przejść do swojego konta."
      tagline="Wróć do dojo."
      subtagline="Ucz się na własnych zasadach."
    >
      {blad === 'potwierdzenie' && (
        <p className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          Link potwierdzający wygasł lub jest nieprawidłowy. Spróbuj się zalogować albo załóż konto ponownie.
        </p>
      )}
      <AuthForm
        mode="login"
        initialRole={rola === ROLES.teacher ? ROLES.teacher : ROLES.student}
        next={safe || null}
      />
    </AuthShell>
  );
}
