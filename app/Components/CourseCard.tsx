import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Layers, BookOpen, User, Code, Languages, Palette, Heart, Camera, type LucideIcon } from 'lucide-react';
import { pluralize, type Course } from '../data/courses';

interface CourseCardProps {
  course: Course;
  /** Opcjonalna zawartość pod metadanymi (np. pasek postępu w „Moich kursach”). */
  children?: ReactNode;
  sizes?: string;
  /** Domyślnie: strona kursu. */
  href?: string;
}

const defaultSizes =
  '(min-width: 1280px) 22vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 90vw';

/** Ikony kategorii – wybierane po nazwie (wielkość liter bez znaczenia). */
const categoryIcons: Record<string, LucideIcon> = {
  PROGRAMOWANIE: Code,
  JĘZYKI: Languages,
  KREATYWNOŚĆ: Palette,
  'ROZWÓJ OSOBISTY': Heart,
  FOTOGRAFIA: Camera,
};

/** Karta kursu – cała karta jest klikalna (rozciągnięty link w tytule). */
export default function CourseCard({ course, children, sizes = defaultSizes, href }: CourseCardProps) {
  const CategoryIcon = categoryIcons[course.category.toUpperCase()] ?? BookOpen;
  const isRemote = course.imageSrc?.startsWith('http') ?? false;

  return (
    <article className="relative h-full flex flex-col overflow-hidden rounded-2xl border border-stone-200/70 bg-[#f9f8f3] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_35px_-18px_rgba(60,40,20,0.45)] group">
      <div className="relative aspect-[16/9] sm:aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#ebe3d3]">
        {course.imageSrc ? (
          <Image
            src={course.imageSrc}
            alt=""
            fill
            sizes={sizes}
            unoptimized={isRemote}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          // brak miniaturki: jasne tło „washi” z ikoną kategorii i bladym znakiem 学
          <div className="absolute inset-0 bg-gradient-to-br from-[#f1e9da] to-[#e2d4bb]">
            <span
              aria-hidden="true"
              className="absolute -bottom-6 -right-1 text-[7.5rem] font-black leading-none text-red-800/10 [font-family:var(--font-noto-serif-jp),serif]"
            >
              学
            </span>
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 shadow-sm ring-1 ring-stone-300/70">
                <CategoryIcon className="h-7 w-7 text-red-600" aria-hidden="true" />
              </span>
            </span>
          </div>
        )}

        <span className="absolute left-3 top-3 z-10 inline-flex max-w-[65%] items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-800 shadow-sm backdrop-blur">
          <CategoryIcon className="h-3 w-3 shrink-0 text-red-600" aria-hidden="true" />
          <span className="truncate">{course.category}</span>
        </span>
        <span
          className={`absolute right-3 top-3 z-10 rounded-full px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm ${
            course.hidden ? 'bg-stone-800' : 'bg-red-600'
          }`}
        >
          {course.hidden ? 'Ukryty' : 'Darmowy'}
        </span>
      </div>

      <div className="flex flex-1 flex-col">
        <div className="flex-1 p-4 sm:p-5">
          <h3 className="font-extrabold text-stone-900 text-base sm:text-lg leading-snug line-clamp-2 group-hover:text-red-600 transition-colors">
            <Link
              href={href ?? `/kursy/${course.id}`}
              className="after:absolute after:inset-0 after:content-[''] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-red-500/60 focus-visible:after:ring-inset focus-visible:after:rounded-2xl"
            >
              {course.title}
            </Link>
          </h3>

          {course.description && (
            <p className="mt-1.5 text-stone-600 text-sm line-clamp-2 leading-relaxed">{course.description}</p>
          )}
        </div>

        <div className="mx-4 sm:mx-5 flex items-center justify-between gap-3 border-t border-stone-200/70 py-3 text-xs font-bold text-stone-600">
          <span className="inline-flex shrink-0 items-center gap-1.5">
            <Layers className="h-4 w-4 text-stone-500" aria-hidden="true" />
            {course.lessonsCount} {pluralize(course.lessonsCount, 'lekcja', 'lekcje', 'lekcji')}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <User className="h-4 w-4 shrink-0 text-stone-500" aria-hidden="true" />
            <span className="truncate">{course.teacherName}</span>
          </span>
        </div>

        {children}
      </div>
    </article>
  );
}
