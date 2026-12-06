import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Circle,
  ClipboardCheck,
  Download,
  ExternalLink,
  ListOrdered,
  Lock,
  PlayCircle,
  Undo2,
} from 'lucide-react';
import { getCurrentProfile } from '@/utils/auth';
import PageLayout from '../../../../Components/PageLayout';
import { isHttpUrl } from '../../../../data/courseInput';
import { ENROLLMENT_COMPLETED } from '../../../../data/constants';
import type { CourseDetail } from '../../../../data/courses';
import {
  getCompletedLessonIds,
  getCourseDetail,
  getEnrollmentStatus,
  getLessonContents,
  getModuleTests,
  type LessonContent,
  type ModuleTestInfo,
} from '../../../../data/queries';
import { setLessonCompleted } from '../../actions';

export const metadata: Metadata = { title: 'Lekcja – Kursiwo' };

const serifJp = '[font-family:var(--font-noto-serif-jp),serif]';

function youtubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    let id: string | null = null;
    if (u.hostname === 'youtu.be') id = u.pathname.slice(1);
    else if (u.hostname.endsWith('youtube.com')) {
      id = u.searchParams.get('v') ?? (u.pathname.startsWith('/embed/') ? u.pathname.split('/')[2] : null);
    }
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
  } catch {
    return null;
  }
}

function fileName(url: string): string {
  try {
    const last = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '');
    return last || url;
  } catch {
    return url;
  }
}

function ContentBlock({ item }: { item: LessonContent }) {
  const url = item.url && isHttpUrl(item.url) ? item.url : null;

  switch (item.typ) {
    case 'tekst':
      return (
        <div className="mx-auto max-w-[68ch] whitespace-pre-line text-[1.05rem] sm:text-lg leading-[1.8] text-stone-800">
          {item.tresc}
        </div>
      );
    case 'wideo': {
      const embed = url ? youtubeEmbed(url) : null;
      const frame = 'overflow-hidden rounded-2xl bg-black shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)] ring-1 ring-stone-900/10';
      if (embed) {
        return (
          <div className={`aspect-video ${frame}`}>
            <iframe
              src={embed}
              title="Wideo z lekcji"
              className="h-full w-full"
              allow="accelerometer; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        );
      }
      if (url) return <video src={url} controls className={`w-full ${frame}`} />;
      return null;
    }
    case 'obraz':
      return url ? (
        <figure className="flex justify-center">
          <a href={url} target="_blank" rel="noopener noreferrer" className="group block" title="Otwórz w pełnym rozmiarze">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt=""
              className="max-h-[70vh] w-auto max-w-full rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-22px_rgba(60,40,20,0.55)] ring-1 ring-stone-200 transition-transform duration-300 group-hover:scale-[1.01]"
            />
          </a>
        </figure>
      ) : null;
    default:
      return url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="group mx-auto flex max-w-[68ch] items-center gap-4 rounded-2xl border border-stone-200 bg-white/70 p-4 transition-colors hover:border-red-600"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
            {item.typ === 'plik' ? (
              <Download className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ExternalLink className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold text-stone-900 group-hover:text-red-600">
              {item.typ === 'plik' ? 'Pobierz plik' : 'Otwórz link'}
            </span>
            <span className="block truncate text-xs text-stone-500">{fileName(url)}</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-stone-400 group-hover:text-red-600" aria-hidden="true" />
        </a>
      ) : null;
  }
}

/** Program kursu z zaznaczoną bieżącą lekcją – po lewej na komputerze, rozwijany na telefonie. */
function CourseOutline({
  course,
  currentLessonId,
  completed,
  moduleTests,
  isOwner,
}: {
  course: CourseDetail;
  currentLessonId: number;
  completed: Set<number>;
  moduleTests: Map<number, ModuleTestInfo>;
  isOwner: boolean;
}) {
  return (
    <ol className="space-y-4">
      {course.modules.map((module, mi) => {
        const test = moduleTests.get(module.id);
        const lessonsDone = module.lessons.every((l) => completed.has(l.id));
        const testAvailable = isOwner || lessonsDone;

        return (
          <li key={module.id}>
            <p className="mb-1.5 flex items-baseline gap-2 px-2 text-[11px] font-extrabold uppercase tracking-[0.15em] text-stone-500">
              <span className="text-red-600">{String(mi + 1).padStart(2, '0')}</span>
              <span className="truncate">{module.title}</span>
            </p>
            <ul className="space-y-0.5">
              {module.lessons.map((lesson) => {
                const current = lesson.id === currentLessonId;
                const done = completed.has(lesson.id);
                return (
                  <li key={lesson.id}>
                    <Link
                      href={`/kursy/${course.id}/lekcje/${lesson.id}`}
                      aria-current={current ? 'page' : undefined}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors ${
                        current
                          ? 'bg-red-600 font-bold text-white shadow-sm'
                          : 'text-stone-700 hover:bg-white hover:text-red-600'
                      }`}
                    >
                      {current ? (
                        <PlayCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : done ? (
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-green-600">
                          <Check className="h-3 w-3 text-white" strokeWidth={3} aria-label="Ukończona" />
                        </span>
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-stone-400" aria-hidden="true" />
                      )}
                      <span className="line-clamp-2">{lesson.title}</span>
                    </Link>
                  </li>
                );
              })}
              {test && (
                <li>
                  {testAvailable ? (
                    <Link
                      href={`/kursy/${course.id}/test/${module.id}`}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-bold text-stone-800 hover:bg-white hover:text-red-600 transition-colors"
                    >
                      {test.passed ? (
                        <Award className="h-4 w-4 shrink-0 text-green-600" aria-label="Zaliczony" />
                      ) : (
                        <ClipboardCheck className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                      )}
                      Test modułu
                    </Link>
                  ) : (
                    <span className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-stone-400">
                      <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Test modułu
                    </span>
                  )}
                </li>
              )}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

export default async function LessonPage({ params }: { params: Promise<{ id: string; lekcjaId: string }> }) {
  const { id, lekcjaId } = await params;
  const courseId = Number(id);
  const lessonId = Number(lekcjaId);
  if (!Number.isInteger(courseId) || !Number.isInteger(lessonId)) notFound();

  // Zapytania niezależne od siebie idą równolegle – każde to osobna podróż do bazy.
  const [profile, course, contents] = await Promise.all([
    getCurrentProfile(),
    getCourseDetail(courseId),
    getLessonContents(lessonId),
  ]);
  if (!profile) redirect(`/logowanie?next=/kursy/${courseId}/lekcje/${lessonId}`);
  if (!course) notFound();

  const flat = course.modules.flatMap((m, mi) =>
    m.lessons.map((l) => ({ ...l, moduleTitle: m.title, moduleNumber: mi + 1 })),
  );
  const index = flat.findIndex((l) => l.id === lessonId);
  if (index === -1) notFound();

  const isOwner = profile.id === course.teacherId;
  const [enrollmentStatus, completedSet, moduleTests] = await Promise.all([
    getEnrollmentStatus(profile.id, courseId),
    getCompletedLessonIds(profile.id, flat.map((l) => l.id)),
    getModuleTests(course.modules.map((m) => m.id), profile.id),
  ]);
  if (!isOwner && enrollmentStatus === null) redirect(`/kursy/${courseId}`);

  const lesson = flat[index];
  const prev = flat[index - 1];
  const next = flat[index + 1];
  const currentModule = course.modules.find((m) => m.lessons.some((l) => l.id === lessonId));
  const completed = completedSet.has(lessonId);
  const moduleTest = currentModule ? moduleTests.get(currentModule.id) : undefined;
  const moduleFinished = !!currentModule && currentModule.lessons.every((l) => completedSet.has(l.id));
  const progress = flat.length === 0 ? 0 : Math.round((completedSet.size / flat.length) * 100);

  const outline = (
    <CourseOutline
      course={course}
      currentLessonId={lessonId}
      completed={completedSet}
      moduleTests={moduleTests}
      isOwner={isOwner}
    />
  );

  const progressBar = (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-stone-600">
        <span>Postęp kursu</span>
        <span className="text-stone-900">{progress}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Postęp kursu"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-2 overflow-hidden rounded-full bg-stone-200"
      >
        <div className="h-full rounded-full bg-red-600 transition-all" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] font-semibold text-stone-500">
        Ukończone lekcje: {completedSet.size} z {flat.length}
      </p>
    </div>
  );

  return (
    <PageLayout>
      <div className="mx-4 sm:mx-8 my-5 sm:my-8 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)] lg:gap-8">
        {/* ---------- program kursu: komputer ---------- */}
        <aside className="hidden lg:block self-start sticky top-6">
          <div className="max-h-[calc(100vh-3rem)] overflow-y-auto rounded-2xl border border-stone-200/70 bg-[#f9f8f3] shadow-sm [scrollbar-width:thin]">
            <div className="border-b border-stone-200/70 p-4">
              <Link
                href={`/kursy/${courseId}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-red-600 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Strona kursu
              </Link>
              <p className="mt-2 font-black leading-snug text-stone-900">{course.title}</p>
              <div className="mt-4">{progressBar}</div>
            </div>
            <nav aria-label="Program kursu" className="p-3">
              {outline}
            </nav>
          </div>
        </aside>

        <div className="min-w-0">
          {/* ---------- program kursu: telefon / tablet ---------- */}
          <details className="group mb-5 rounded-2xl border border-stone-200/70 bg-[#f9f8f3] shadow-sm lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <ListOrdered className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-black text-stone-900">{course.title}</span>
                <span className="block text-xs font-semibold text-stone-500">
                  Program kursu · {progress}% ukończone
                </span>
              </span>
              <ChevronDown className="h-5 w-5 shrink-0 text-stone-500 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="border-t border-stone-200/70 p-3">
              <div className="mb-4 px-2">{progressBar}</div>
              <nav aria-label="Program kursu">{outline}</nav>
            </div>
          </details>

          {/* ---------- nagłówek lekcji ---------- */}
          <header className="relative overflow-hidden rounded-3xl border border-stone-200/70 bg-[#f9f8f3] px-6 py-7 sm:px-10 sm:py-9 shadow-sm">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -right-2 -top-6 text-[8rem] sm:text-[10rem] leading-none font-black text-stone-900/[0.04] ${serifJp}`}
            >
              学
            </span>
            <span aria-hidden="true" className="absolute left-0 top-8 h-12 w-1.5 rounded-r-full bg-red-600" />

            <nav aria-label="Ścieżka" className="relative flex flex-wrap items-center gap-1.5 text-xs font-bold text-stone-500">
              <Link href="/kursy" className="hover:text-red-600">
                Kursy
              </Link>
              <span aria-hidden="true">/</span>
              <Link href={`/kursy/${courseId}`} className="max-w-[16rem] truncate hover:text-red-600">
                {course.title}
              </Link>
            </nav>

            <p className="relative mt-4 text-xs font-extrabold uppercase tracking-[0.18em] text-red-600">
              Moduł {lesson.moduleNumber} · {lesson.moduleTitle}
            </p>
            <h1 className="relative mt-2 text-3xl sm:text-4xl lg:text-[2.75rem] font-black leading-tight tracking-tight text-stone-900 text-balance">
              {lesson.title}
            </h1>
            <div className="relative mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-stone-900 px-3 py-1 text-xs font-bold text-white">
                Lekcja {index + 1} z {flat.length}
              </span>
              {completed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Ukończona
                </span>
              )}
              {isOwner && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                  Podgląd autora
                </span>
              )}
            </div>
          </header>

          {/* ---------- treść ---------- */}
          <article className="mt-6 rounded-3xl border border-stone-200/70 bg-[#fcfbf7] px-5 py-8 sm:px-10 sm:py-12 shadow-sm">
            {contents.length === 0 ? (
              <p className="py-6 text-center text-stone-600">Ta lekcja nie ma jeszcze treści.</p>
            ) : (
              <div className="space-y-8 sm:space-y-10">
                {contents.map((item) => (
                  <ContentBlock key={item.id} item={item} />
                ))}
              </div>
            )}

            {/* pieczęć kończąca lekcję */}
            <div aria-hidden="true" className="mt-12 flex items-center justify-center gap-4">
              <span className="h-px w-16 bg-stone-300" />
              <span
                className={`flex h-9 w-9 -rotate-6 items-center justify-center rounded-md bg-red-600 text-sm font-black text-white ${serifJp}`}
              >
                終
              </span>
              <span className="h-px w-16 bg-stone-300" />
            </div>
          </article>

          {!isOwner && enrollmentStatus === ENROLLMENT_COMPLETED && (
            <p className="mt-6 flex items-center gap-3 rounded-2xl border border-green-300 bg-green-50 px-5 py-4 text-sm font-bold text-green-800">
              <Award className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                Ukończyłeś ten kurs! Certyfikat znajdziesz w{' '}
                <Link href="/moje-kursy" className="underline">
                  Moich kursach
                </Link>
                .
              </span>
            </p>
          )}

          {!isOwner && moduleFinished && moduleTest && !moduleTest.passed && currentModule && (
            <Link
              href={`/kursy/${courseId}/test/${currentModule.id}`}
              className="mt-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-bold text-red-700 hover:bg-red-100 transition-colors"
            >
              <ClipboardCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="flex-1">Ukończyłeś wszystkie lekcje modułu – przejdź do testu końcowego</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          )}

          {/* ---------- ukończenie ---------- */}
          <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-stone-200/70 bg-[#f9f8f3] px-5 py-5 text-center shadow-sm sm:flex-row sm:justify-between sm:text-left">
            <div>
              <p className="font-extrabold text-stone-900">
                {completed ? 'Ta lekcja jest ukończona.' : 'Przerobiłeś materiał?'}
              </p>
              <p className="text-sm text-stone-600">
                {completed
                  ? 'Świetnie! Możesz przejść dalej albo cofnąć oznaczenie.'
                  : 'Oznacz lekcję jako ukończoną, żeby zapisać postęp.'}
              </p>
            </div>
            <form action={setLessonCompleted.bind(null, courseId, lessonId, !completed)}>
              <button
                type="submit"
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2 ${
                  completed
                    ? 'border border-stone-300 bg-white text-stone-800 hover:border-red-600 hover:text-red-600'
                    : 'bg-red-600 text-white shadow-md hover:bg-red-700'
                }`}
              >
                {completed ? <Undo2 className="h-4 w-4" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
                {completed ? 'Cofnij ukończenie' : 'Oznacz jako ukończoną'}
              </button>
            </form>
          </div>

          {/* ---------- poprzednia / następna ---------- */}
          <nav aria-label="Nawigacja między lekcjami" className="mt-6 grid gap-4 sm:grid-cols-2">
            {prev ? (
              <Link
                href={`/kursy/${courseId}/lekcje/${prev.id}`}
                className="group flex items-center gap-4 rounded-2xl border border-stone-200/70 bg-white/60 p-4 transition-all hover:-translate-y-0.5 hover:border-red-600 hover:shadow-md"
              >
                <ArrowLeft className="h-5 w-5 shrink-0 text-stone-400 group-hover:text-red-600" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                    Poprzednia lekcja
                  </span>
                  <span className="block truncate font-bold text-stone-900 group-hover:text-red-600">{prev.title}</span>
                </span>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {next ? (
              <Link
                href={`/kursy/${courseId}/lekcje/${next.id}`}
                className="group flex items-center justify-end gap-4 rounded-2xl border border-stone-200/70 bg-white/60 p-4 text-right transition-all hover:-translate-y-0.5 hover:border-red-600 hover:shadow-md"
              >
                <span className="min-w-0">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                    Następna lekcja
                  </span>
                  <span className="block truncate font-bold text-stone-900 group-hover:text-red-600">{next.title}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-stone-400 group-hover:text-red-600" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href={`/kursy/${courseId}`}
                className="group flex items-center justify-end gap-4 rounded-2xl border border-stone-200/70 bg-white/60 p-4 text-right transition-all hover:-translate-y-0.5 hover:border-red-600 hover:shadow-md"
              >
                <span className="min-w-0">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                    To ostatnia lekcja
                  </span>
                  <span className="block truncate font-bold text-stone-900 group-hover:text-red-600">Wróć do kursu</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-stone-400 group-hover:text-red-600" aria-hidden="true" />
              </Link>
            )}
          </nav>
        </div>
      </div>
    </PageLayout>
  );
}
