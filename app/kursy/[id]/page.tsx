import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Award, Check, Circle, ClipboardCheck, Layers, Lock, Play, User } from 'lucide-react';
import { getCurrentProfile } from '@/utils/auth';
import ButtonLink from '../../Components/ButtonLink';
import ConfirmSubmitButton from '../../Components/ConfirmSubmitButton';
import PageLayout from '../../Components/PageLayout';
import { ENROLLMENT_COMPLETED } from '../../data/constants';
import { pluralize } from '../../data/courses';
import {
  getCertificateNumberForCourse,
  getCompletedLessonIds,
  getCourseDetail,
  getEnrollmentStatus,
  getModuleTests,
} from '../../data/queries';
import { enrollInCourse, leaveCourse } from './actions';

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const course = Number.isInteger(Number(id)) ? await getCourseDetail(Number(id)) : null;
  return { title: course ? `${course.title} – Kursiwo` : 'Kurs – Kursiwo' };
}

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{ blad?: string }>;
}) {
  const { id } = await params;
  const { blad } = await searchParams;
  const courseId = Number(id);
  if (!Number.isInteger(courseId)) notFound();

  const [course, profile] = await Promise.all([getCourseDetail(courseId), getCurrentProfile()]);
  if (!course) notFound();

  const isOwner = profile?.id === course.teacherId;
  const lessonIdsForQuery = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  // status zapisu, postęp, testy i certyfikat – wszystko naraz
  const [enrollmentStatus, completedEarly, moduleTestsEarly, certificateEarly] = await Promise.all([
    profile ? getEnrollmentStatus(profile.id, courseId) : Promise.resolve(null),
    profile ? getCompletedLessonIds(profile.id, lessonIdsForQuery) : Promise.resolve(new Set<number>()),
    getModuleTests(course.modules.map((m) => m.id), profile?.id ?? null),
    profile ? getCertificateNumberForCourse(profile.id, courseId) : Promise.resolve(null),
  ]);
  const enrolled = enrollmentStatus !== null;
  const courseCompleted = enrollmentStatus === ENROLLMENT_COMPLETED;
  const canLearn = isOwner || enrolled;

  const lessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  const completed = completedEarly;
  const moduleTests = moduleTestsEarly;
  const certificateNumber = enrolled ? certificateEarly : null;
  const nextLessonId = lessonIds.find((l) => !completed.has(l)) ?? lessonIds[0];
  const allLessonsDone = lessonIds.length > 0 && lessonIds.every((l) => completed.has(l));
  const isRemote = course.imageSrc?.startsWith('http') ?? false;

  return (
    <PageLayout>
      <div className="mx-4 sm:mx-8 pt-4 sm:pt-6 pb-8">
        <Link
          href="/kursy"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-700 hover:text-red-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Wszystkie kursy
        </Link>

        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-red-600">{course.category}</p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-black tracking-tight text-stone-900">{course.title}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-bold text-stone-600">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4" aria-hidden="true" />
                {course.teacherName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-4 h-4" aria-hidden="true" />
                {course.modules.length} {pluralize(course.modules.length, 'moduł', 'moduły', 'modułów')} ·{' '}
                {lessonIds.length} {pluralize(lessonIds.length, 'lekcja', 'lekcje', 'lekcji')}
              </span>
              {course.hidden && (
                <span className="rounded-full bg-stone-800 px-3 py-0.5 text-xs text-white">Ukryty – widoczny tylko dla Ciebie</span>
              )}
            </div>

            {course.description && (
              <p className="mt-5 max-w-2xl whitespace-pre-line text-stone-700 leading-relaxed">{course.description}</p>
            )}

            <h2 className="mt-8 mb-3 text-2xl font-black tracking-tight text-stone-900">Program kursu</h2>
            {course.modules.length === 0 ? (
              <p className="rounded-xl border border-stone-200/60 bg-[#f9f8f3] px-5 py-6 text-stone-600">
                Nauczyciel jeszcze nie dodał modułów do tego kursu.
              </p>
            ) : (
              <ol className="space-y-4">
                {course.modules.map((module, mi) => (
                  <li key={module.id} className="overflow-hidden rounded-2xl border border-stone-200/60 bg-[#f9f8f3] shadow-sm">
                    <h3 className="border-b border-stone-200/60 bg-stone-100/70 px-5 py-3 font-extrabold text-stone-900">
                      <span className="text-red-600">Moduł {mi + 1}.</span> {module.title}
                    </h3>
                    {module.lessons.length === 0 ? (
                      <p className="px-5 py-3 text-sm text-stone-500">Brak lekcji w tym module.</p>
                    ) : (
                      <ul className="divide-y divide-stone-200/60">
                        {module.lessons.map((lesson, li) => {
                          const done = completed.has(lesson.id);
                          const inner = (
                            <>
                              {canLearn ? (
                                done ? (
                                  <Check className="w-4 h-4 text-green-600 shrink-0" aria-label="Ukończona" />
                                ) : (
                                  <Circle className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                                )
                              ) : (
                                <Lock className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                              )}
                              <span className="text-sm font-medium">
                                {li + 1}. {lesson.title}
                              </span>
                            </>
                          );
                          return (
                            <li key={lesson.id}>
                              {canLearn ? (
                                <Link
                                  href={`/kursy/${course.id}/lekcje/${lesson.id}`}
                                  className="flex items-center gap-3 px-5 py-3 text-stone-800 hover:bg-white hover:text-red-600 transition-colors"
                                >
                                  {inner}
                                </Link>
                              ) : (
                                <div className="flex items-center gap-3 px-5 py-3 text-stone-600">{inner}</div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {(() => {
                      const test = moduleTests.get(module.id);
                      if (!test) return null;
                      const lessonsDone = module.lessons.every((l) => completed.has(l.id));
                      const available = isOwner || (enrolled && lessonsDone);
                      const status = test.passed
                        ? `Zaliczony (najlepszy wynik: ${test.best}%)`
                        : test.best !== null
                          ? `Niezaliczony (najlepszy wynik: ${test.best}%, próg ${test.threshold}%)`
                          : `Próg zaliczenia: ${test.threshold}%`;
                      const body = (
                        <>
                          {test.passed ? (
                            <Check className="w-4 h-4 text-green-600 shrink-0" aria-label="Zaliczony" />
                          ) : available ? (
                            <ClipboardCheck className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                          ) : (
                            <Lock className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                          )}
                          <span className="text-sm font-bold">Test końcowy modułu</span>
                          <span className="text-xs font-medium text-stone-500">
                            {available || test.passed ? status : 'Dostępny po ukończeniu lekcji modułu'}
                          </span>
                        </>
                      );
                      return available ? (
                        <Link
                          href={`/kursy/${course.id}/test/${module.id}`}
                          className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-stone-200/60 bg-red-50/60 px-5 py-3 text-stone-900 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          {body}
                        </Link>
                      ) : (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-stone-200/60 px-5 py-3 text-stone-600">
                          {body}
                        </div>
                      );
                    })()}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <aside className="order-first lg:order-none lg:sticky lg:top-4 self-start overflow-hidden rounded-2xl border border-stone-200/60 bg-[#f9f8f3] shadow-sm">
            {course.imageSrc && (
              <div className="relative h-48 w-full bg-stone-300">
                <Image
                  src={course.imageSrc}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 340px, 100vw"
                  unoptimized={isRemote}
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-5 space-y-3">
              <p className="text-2xl font-black text-stone-900">Darmowy</p>

              {blad === 'zapis' && (
                <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                  Nie udało się zapisać na kurs. Spróbuj ponownie.
                </p>
              )}

              {isOwner ? (
                <>
                  <p className="text-sm font-medium text-stone-700">To Twój kurs – masz podgląd wszystkich lekcji.</p>
                  <ButtonLink href="/panel-nauczyciela" variant="secondary" className="w-full">
                    <span>Panel nauczyciela</span>
                  </ButtonLink>
                </>
              ) : enrolled ? (
                <>
                  {courseCompleted && (
                    <p className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm font-bold text-green-800">
                      Kurs ukończony – gratulacje!
                    </p>
                  )}
                  {courseCompleted && certificateNumber ? (
                    <ButtonLink href={`/certyfikat/${certificateNumber}`} className="w-full">
                      <Award className="w-5 h-5" aria-hidden="true" />
                      <span>Zobacz certyfikat</span>
                    </ButtonLink>
                  ) : nextLessonId && !allLessonsDone ? (
                    <ButtonLink href={`/kursy/${course.id}/lekcje/${nextLessonId}`} className="w-full">
                      <Play className="w-5 h-5" aria-hidden="true" />
                      <span>{completed.size > 0 ? 'Kontynuuj naukę' : 'Zacznij naukę'}</span>
                    </ButtonLink>
                  ) : allLessonsDone ? (
                    <p className="text-sm text-stone-700">
                      Wszystkie lekcje ukończone. Zalicz testy modułów, aby ukończyć kurs i odebrać certyfikat.
                    </p>
                  ) : (
                    <p className="text-sm text-stone-600">Jesteś zapisany. Lekcje pojawią się, gdy nauczyciel je doda.</p>
                  )}

                  <form action={leaveCourse.bind(null, course.id)}>
                    <ConfirmSubmitButton
                      message="Opuścić ten kurs? Twój postęp i wyniki testów z tego kursu zostaną usunięte."
                      className="w-full rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-bold text-stone-700 hover:border-red-600 hover:text-red-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50"
                    >
                      Opuść kurs
                    </ConfirmSubmitButton>
                  </form>
                </>
              ) : profile ? (
                <form action={enrollInCourse.bind(null, course.id)}>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center bg-red-600 hover:bg-red-700 text-white text-base font-semibold px-8 py-3.5 rounded-full shadow-md hover:shadow-lg transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2"
                  >
                    Zapisz się na kurs
                  </button>
                </form>
              ) : (
                <>
                  <ButtonLink href={`/logowanie?next=/kursy/${course.id}`} className="w-full">
                    <span>Zaloguj się, aby zapisać</span>
                  </ButtonLink>
                  <p className="text-center text-sm text-stone-600">
                    Nie masz konta?{' '}
                    <Link href={`/rejestracja?next=/kursy/${course.id}`} className="font-bold text-stone-900 hover:text-red-600">
                      Załóż je za darmo
                    </Link>
                  </p>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
    </PageLayout>
  );
}
