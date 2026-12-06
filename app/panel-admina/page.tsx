import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Award, BookOpen, GraduationCap, Info, Lock, Users } from 'lucide-react';
import { getCurrentProfile } from '@/utils/auth';
import AdminPanel from '../Components/AdminPanel';
import ButtonLink from '../Components/ButtonLink';
import PageHeader from '../Components/PageHeader';
import PageLayout from '../Components/PageLayout';
import { getAdminData } from '../data/admin';
import { ROLES } from '../data/constants';

export const metadata: Metadata = {
  title: 'Panel admina – Kursiwo',
  description: 'Zarządzanie użytkownikami i kursami.',
};

export default async function AdminPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/logowanie?next=/panel-admina');

  if (profile.role !== ROLES.admin) {
    return (
      <PageLayout>
        <PageHeader title="Panel admina" description="Ta strona jest dostępna tylko dla administratorów." />
        <div className="mx-4 sm:mx-8 mt-6">
          <ButtonLink href="/">Wróć na stronę główną</ButtonLink>
        </div>
      </PageLayout>
    );
  }

  const data = await getAdminData();

  const cards = data.stats
    ? [
        {
          label: 'Użytkownicy',
          value: data.stats.users,
          hint: `${data.stats.students} uczniów · ${data.stats.teachers} nauczycieli · ${data.stats.admins} adminów`,
          icon: Users,
        },
        {
          label: 'Kursy',
          value: data.stats.courses,
          hint: `${data.stats.published} opublikowanych · ${data.stats.blockedCourses} zablokowanych`,
          icon: BookOpen,
        },
        { label: 'Zapisy na kursy', value: data.stats.enrollments, hint: 'aktywne i ukończone', icon: GraduationCap },
        { label: 'Certyfikaty', value: data.stats.certificates, hint: 'wydane uczniom', icon: Award },
        { label: 'Zablokowane konta', value: data.stats.blockedUsers, hint: 'nie mogą się zalogować', icon: Lock },
      ]
    : [];

  return (
    <PageLayout>
      <PageHeader
        title="Panel admina"
        description={`Witaj, ${profile.name}! Tutaj zarządzasz użytkownikami i kursami całej platformy.`}
      />

      <div className="mx-4 sm:mx-8 my-6 space-y-8">
        {data.error ? (
          <p className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {data.missingFunctions
                ? 'Panel wymaga jednorazowego uruchomienia pliku supabase/panel_admina.sql w Supabase (SQL Editor).'
                : data.error}
            </span>
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {cards.map(({ label, value, hint, icon: Icon }, i) => (
                <div
                  key={label}
                  className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-sm ${
                    i === 0 ? 'col-span-2 lg:col-span-1 border-stone-900 bg-stone-900 text-white' : 'border-stone-200/70 bg-[#f9f8f3]'
                  }`}
                >
                  <Icon
                    className={`absolute right-3 top-3 h-5 w-5 ${i === 0 ? 'text-red-500' : 'text-red-600'}`}
                    aria-hidden="true"
                  />
                  <dt className={`text-xs font-extrabold uppercase tracking-wider ${i === 0 ? 'text-stone-300' : 'text-stone-500'}`}>
                    {label}
                  </dt>
                  <dd className="mt-1 text-3xl sm:text-4xl font-black">{value}</dd>
                  <dd className={`mt-1 text-[11px] font-semibold leading-snug ${i === 0 ? 'text-stone-400' : 'text-stone-500'}`}>
                    {hint}
                  </dd>
                </div>
              ))}
            </dl>

            <AdminPanel users={data.users} courses={data.courses} currentUserId={profile.id} />
          </>
        )}
      </div>
    </PageLayout>
  );
}
