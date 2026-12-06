import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Eye, Info } from 'lucide-react';
import { getCurrentProfile } from '@/utils/auth';
import CourseEditForm from '../../../../Components/CourseEditForm';
import CourseForm from '../../../../Components/CourseForm';
import PageHeader from '../../../../Components/PageHeader';
import PageLayout from '../../../../Components/PageLayout';
import { ROLES } from '../../../../data/constants';
import { getCategories, getCourseForEdit, getCourseFullForEdit } from '../../../../data/queries';

export const metadata: Metadata = { title: 'Edycja kursu – Kursiwo' };

const linkClass = 'inline-flex items-center gap-1.5 text-sm font-bold text-stone-700 hover:text-red-600 transition-colors';

export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const courseId = Number(id);
  if (!Number.isInteger(courseId)) notFound();

  const profile = await getCurrentProfile();
  if (!profile) redirect(`/logowanie?rola=nauczyciel&next=/panel-nauczyciela/kurs/${courseId}/edycja`);
  if (profile.role !== ROLES.teacher) redirect('/panel-nauczyciela');

  const [basic, full, categories] = await Promise.all([
    getCourseForEdit(courseId, profile.id),
    getCourseFullForEdit(courseId),
    getCategories(),
  ]);
  if (!basic) notFound();

  return (
    <PageLayout>
      <PageHeader
        title="Edycja kursu"
        description={`Zmieniasz kurs „${basic.tytul}”. Możesz poprawić dane kursu, moduły, lekcje, ich treści i testy.`}
      />

      <div className="mx-4 sm:mx-8 my-6 space-y-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/panel-nauczyciela" className={linkClass}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Panel nauczyciela
          </Link>
          <Link href={`/kursy/${courseId}`} className={linkClass}>
            <Eye className="w-4 h-4" aria-hidden="true" />
            Zobacz stronę kursu
          </Link>
        </div>

        {full.course ? (
          <>
            <p className="flex items-start gap-2 rounded-xl border border-stone-200 bg-white/60 px-4 py-3 text-sm text-stone-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>
                Zmiany w istniejących lekcjach nie kasują postępu uczniów. Postęp znika tylko w lekcjach, które usuniesz.
                Wszystko zapisuje się dopiero po kliknięciu „Zapisz zmiany”.
              </span>
            </p>
            <CourseForm categories={categories} userId={profile.id} courseId={courseId} initial={full.course} />
          </>
        ) : (
          <>
            <p className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {full.missingFunction
                  ? 'Edycja modułów i lekcji wymaga jednorazowego uruchomienia pliku supabase/edycja_kursu.sql w Supabase (SQL Editor). Do tego czasu możesz zmienić podstawowe dane kursu.'
                  : 'Nie udało się wczytać programu kursu. Możesz zmienić podstawowe dane kursu.'}
              </span>
            </p>
            <CourseEditForm course={basic} categories={categories} userId={profile.id} />
          </>
        )}
      </div>
    </PageLayout>
  );
}
