import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getCurrentProfile } from '@/utils/auth';
import PageLayout from '../../../../Components/PageLayout';
import TestForm from '../../../../Components/TestForm';
import {
  getCertificateNumberForCourse,
  getCompletedLessonIds,
  getCourseDetail,
  getModuleTest,
  isEnrolled,
} from '../../../../data/queries';

export const metadata: Metadata = { title: 'Test modułu – Kursiwo' };

export default async function ModuleTestPage({ params }: { params: Promise<{ id: string; modulId: string }> }) {
  const { id, modulId } = await params;
  const courseId = Number(id);
  const moduleId = Number(modulId);
  if (!Number.isInteger(courseId) || !Number.isInteger(moduleId)) notFound();

  const profile = await getCurrentProfile();
  if (!profile) redirect(`/logowanie?next=/kursy/${courseId}/test/${moduleId}`);

  const course = await getCourseDetail(courseId);
  if (!course) notFound();

  const moduleIndex = course.modules.findIndex((m) => m.id === moduleId);
  if (moduleIndex === -1) notFound();
  const courseModule = course.modules[moduleIndex];

  const isOwner = profile.id === course.teacherId;
  if (!isOwner && !(await isEnrolled(profile.id, courseId))) redirect(`/kursy/${courseId}`);

  const test = await getModuleTest(moduleId);
  if (!test) notFound();

  // Uczeń odblokowuje test po ukończeniu wszystkich lekcji modułu.
  let locked = false;
  if (!isOwner) {
    const done = await getCompletedLessonIds(profile.id, courseModule.lessons.map((l) => l.id));
    locked = courseModule.lessons.some((l) => !done.has(l.id));
  }
  const certificateNumber = isOwner ? null : await getCertificateNumberForCourse(profile.id, courseId);

  return (
    <PageLayout>
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-8 pt-5 sm:pt-8 pb-12">
        <Link
          href={`/kursy/${courseId}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-700 hover:text-red-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {course.title}
        </Link>

        <header className="mt-6 sm:mt-8 mb-8 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-red-600">
            Moduł {moduleIndex + 1}. {courseModule.title}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-stone-900 leading-tight text-balance">
            {test.tytul}
          </h1>
        </header>

        {locked ? (
          <div className="rounded-2xl border border-stone-200/60 bg-[#f9f8f3] p-6 sm:p-8 shadow-sm text-center">
            <p className="font-bold text-stone-900">Test jest jeszcze zablokowany.</p>
            <p className="mt-1 text-sm text-stone-700">Ukończ wszystkie lekcje tego modułu, a test odblokuje się automatycznie.</p>
            <Link href={`/kursy/${courseId}`} className="mt-4 inline-block text-sm font-bold text-red-600 hover:underline">
              Wróć do programu kursu
            </Link>
          </div>
        ) : (
          <TestForm courseId={courseId} test={test} preview={isOwner} certificateNumber={certificateNumber} />
        )}
      </div>
    </PageLayout>
  );
}