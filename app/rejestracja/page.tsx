import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentProfile } from '@/utils/auth';
import { safeNext } from '@/utils/safeNext';
import AuthForm from '../Components/AuthForm';
import AuthShell from '../Components/AuthShell';
import { ROLES } from '../data/constants';

export const metadata: Metadata = {
  title: 'Załóż konto – Kursiwo',
  description: 'Dołącz do Kursiwo jako uczeń lub nauczyciel.',
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ rola?: string; next?: string }>;
}) {
  const { rola, next } = await searchParams;
  const safe = next ? safeNext(next, '') : '';

  if (await getCurrentProfile()) redirect(safe || '/');

  return (
    <AuthShell
      title="Załóż konto"
      description="Wybierz rolę i dołącz do Kursiwo – uczniowie uczą się za darmo, nauczyciele tworzą własne kursy."
      tagline="Dołącz do dojo."
      subtagline="Darmowe kursy. Większe możliwości."
    >
      <AuthForm
        mode="register"
        initialRole={rola === ROLES.teacher ? ROLES.teacher : ROLES.student}
        next={safe || null}
      />
    </AuthShell>
  );
}
