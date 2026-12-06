import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getCurrentProfile } from '@/utils/auth';
import PageHeader from '../../../Components/PageHeader';
import PageLayout from '../../../Components/PageLayout';
import { ENROLLMENT_COMPLETED, ROLES } from '../../../data/constants';
import { pluralize } from '../../../data/courses';
import { getCourseDetail, getCourseStats } from '../../../data/queries';

export const metadata: Metadata = { title: 'Statystyki kursu – Kursiwo' };

export default async function CourseStatsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const courseId = Number(id);
  if (!Number.isInteger(courseId)) notFound();

  const profile = await getCurrentProfile();
  if (!profile) redirect(`/logowanie?rola=nauczyciel&next=/panel-nauczyciela/kurs/${courseId}`);
  if (profile.role !== ROLES.teacher) redirect('/panel-nauczyciela');

  const course = await getCourseDetail(courseId);
  if (!course || course.teacherId !== profile.id) notFound();
  const stats = await getCourseStats(courseId);
  if (!stats) notFound();

  const totalSteps = stats.lessons + stats.tests;
  const rows = stats.students.map((s) => {
    const done = s.doneLessons + s.passedTests;
    return { ...s, progress: totalSteps === 0 ? 0 : Math.min(100, Math.round((done / totalSteps) * 100)) };
  });
  const finished = rows.filter((r) => r.status === ENROLLMENT_COMPLETED).length;
  const average = rows.length === 0 ? 0 : Math.round(rows.reduce((sum, r) => sum + r.progress, 0) / rows.length);

  const cards = [
    { label: pluralize(rows.length, 'Zapisany uczeń', 'Zapisanych uczniów', 'Zapisanych uczniów'), value: rows.length },
    { label: 'Ukończyło kurs', value: finished },
    { label: 'Średni postęp', value: `${average}%` },
  ];

  return (
    <PageLayout>
      <PageHeader title="Statystyki kursu" description={`„${course.title}” – postępy zapisanych uczniów.`} />

      <div className="mx-4 sm:mx-8 my-6 space-y-6">
        <Link
          href="/panel-nauczyciela"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-700 hover:text-red-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Panel nauczyciela
        </Link>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {cards.map((c) => (
            <div key={c.label} className="rounded-2xl border border-stone-200/60 bg-[#f9f8f3] p-5 shadow-sm">
              <dd className="text-3xl font-black text-stone-900">{c.value}</dd>
              <dt className="mt-1 text-sm font-bold text-stone-600">{c.label}</dt>
            </div>
          ))}
        </dl>

        {rows.length === 0 ? (
          <p className="rounded-2xl border border-stone-200/60 bg-[#f9f8f3] px-6 py-10 text-center text-stone-600">
            Nikt jeszcze nie zapisał się na ten kurs.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-stone-200/60 bg-[#f9f8f3] shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Postępy uczniów w kursie {course.title}</caption>
              <thead className="border-b border-stone-200 bg-stone-100/70 text-xs font-extrabold uppercase tracking-wider text-stone-600">
                <tr>
                  <th scope="col" className="px-4 py-3">Uczeń</th>
                  <th scope="col" className="px-4 py-3">Zapisany</th>
                  <th scope="col" className="px-4 py-3">Lekcje</th>
                  <th scope="col" className="px-4 py-3">Testy</th>
                  <th scope="col" className="px-4 py-3">Postęp</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <th scope="row" className="px-4 py-3 font-bold text-stone-900">{r.name}</th>
                    <td className="px-4 py-3 text-stone-700">
                      {new Date(r.enrolledAt).toLocaleDateString('pl-PL')}
                    </td>
                    <td className="px-4 py-3 text-stone-700">{r.doneLessons} / {stats.lessons}</td>
                    <td className="px-4 py-3 text-stone-700">{r.passedTests} / {stats.tests}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          role="progressbar"
                          aria-label={`Postęp ucznia ${r.name}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={r.progress}
                          className="h-2 w-24 overflow-hidden rounded-full bg-stone-200"
                        >
                          <div className="h-full rounded-full bg-red-600" style={{ width: `${r.progress}%` }} />
                        </div>
                        <span className="text-xs font-bold text-stone-700">{r.progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          r.status === ENROLLMENT_COMPLETED ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-800'
                        }`}
                      >
                        {r.status === ENROLLMENT_COMPLETED ? 'Ukończony' : 'W trakcie'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
