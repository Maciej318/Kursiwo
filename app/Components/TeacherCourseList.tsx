import Link from 'next/link';
import { ChartColumn, Eye, EyeOff, Pencil, Trash2, Users } from 'lucide-react';
import { pluralize } from '../data/courses';
import type { TeacherCourse } from '../data/queries';
import { deleteCourse, setCourseHidden } from '../panel-nauczyciela/actions';
import ConfirmSubmitButton from './ConfirmSubmitButton';

const smallBtn =
  'inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-700 hover:border-red-600 hover:text-red-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50';

/** Lista kursów zalogowanego nauczyciela (także ukrytych) z podstawowymi akcjami. */
export default function TeacherCourseList({ courses }: { courses: TeacherCourse[] }) {
  if (courses.length === 0) {
    return (
      <p className="rounded-2xl border border-stone-200/60 bg-[#f9f8f3] px-6 py-10 text-center text-stone-600">
        Nie masz jeszcze żadnych kursów. Kliknij „Stwórz kurs”, aby dodać pierwszy.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {courses.map((course) => (
        <li
          key={course.id}
          className="flex flex-col gap-3 rounded-2xl border border-stone-200/60 bg-[#f9f8f3] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/kursy/${course.id}`}
                className="truncate font-extrabold text-stone-900 hover:text-red-600 transition-colors"
              >
                {course.title}
              </Link>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  course.blocked
                    ? 'bg-red-100 text-red-800'
                    : course.hidden
                      ? 'bg-stone-800 text-white'
                      : 'bg-green-100 text-green-800'
                }`}
              >
                {course.blocked ? 'Zablokowany przez administratora' : course.hidden ? 'Ukryty' : 'Opublikowany'}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-stone-600">
              {course.category} · {course.modulesCount}{' '}
              {pluralize(course.modulesCount, 'moduł', 'moduły', 'modułów')} · {course.lessonsCount}{' '}
              {pluralize(course.lessonsCount, 'lekcja', 'lekcje', 'lekcji')} ·{' '}
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {course.enrolled} {pluralize(course.enrolled, 'uczeń', 'uczniów', 'uczniów')}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Link href={`/panel-nauczyciela/kurs/${course.id}/edycja`} className={smallBtn}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edytuj
            </Link>
            <Link href={`/panel-nauczyciela/kurs/${course.id}`} className={smallBtn}>
              <ChartColumn className="h-3.5 w-3.5" aria-hidden="true" />
              Statystyki
            </Link>
            <form action={setCourseHidden.bind(null, course.id, !course.hidden)}>
              <button
                type="submit"
                disabled={course.blocked}
                title={course.blocked ? 'Kurs zablokował administrator – nie można go opublikować' : undefined}
                className={`${smallBtn} disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {course.hidden ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {course.hidden ? 'Opublikuj' : 'Ukryj'}
              </button>
            </form>
            <form action={deleteCourse.bind(null, course.id)}>
              <ConfirmSubmitButton
                message={`Usunąć kurs „${course.title}”? Zniknie też postęp uczniów. Tej operacji nie można cofnąć.`}
                className={`${smallBtn} hover:bg-red-50`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Usuń
              </ConfirmSubmitButton>
            </form>
          </div>
        </li>
      ))}
    </ul>
  );
}
