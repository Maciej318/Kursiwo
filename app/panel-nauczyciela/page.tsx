import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentProfile } from '@/utils/auth';
import ButtonLink from '../Components/ButtonLink';
import CreateCourseSection from '../Components/CreateCourseSection';
import PageHeader from '../Components/PageHeader';
import PageLayout from '../Components/PageLayout';
import TeacherCourseList from '../Components/TeacherCourseList';
import { ROLES } from '../data/constants';
import { getCategories, getTeacherCourses } from '../data/queries';

export const metadata: Metadata = {
  title: 'Panel nauczyciela – Kursiwo',
  description: 'Twórz kursy i zarządzaj nimi.',
};

export default async function TeacherPanelPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/logowanie?rola=nauczyciel&next=/panel-nauczyciela');

  if (profile.role !== ROLES.teacher) {
    return (
      <PageLayout>
        <PageHeader
          title="Panel nauczyciela"
          description="Ta strona jest dostępna tylko dla kont nauczycielskich. Twoje konto jest kontem ucznia."
        />
        <div className="mx-4 sm:mx-8 mt-6">
          <ButtonLink href="/kursy">Przeglądaj kursy</ButtonLink>
        </div>
      </PageLayout>
    );
  }

  const [categories, courses] = await Promise.all([getCategories(), getTeacherCourses(profile.id)]);

  return (
    <PageLayout>
      <PageHeader
        title="Panel nauczyciela"
        description={`Witaj, ${profile.name}! Tutaj tworzysz kursy, dzielisz je na moduły i lekcje oraz decydujesz, kiedy zobaczą je uczniowie.`}
      />

      <div className="mx-4 sm:mx-8 my-6 space-y-8">
        <CreateCourseSection categories={categories} userId={profile.id} />

        <section aria-label="Twoje kursy">
          <h2 className="mb-4 text-2xl font-black tracking-tight text-stone-900">Twoje kursy</h2>
          <TeacherCourseList courses={courses} />
        </section>
      </div>
    </PageLayout>
  );
}
