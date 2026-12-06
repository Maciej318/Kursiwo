import type { Metadata } from 'next';
import Image from 'next/image';
import CourseCatalog from '../Components/CourseCatalog';
import PageHeader from '../Components/PageHeader';
import PageLayout from '../Components/PageLayout';
import { getPublishedCourses } from '../data/queries';

export const metadata: Metadata = {
  title: 'Kursy – Kursiwo',
  description: 'Przeglądaj katalog darmowych kursów Kursiwo.',
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const initialQuery = Array.isArray(q) ? (q[0] ?? '') : (q ?? '');
  const courses = await getPublishedCourses();

  return (
    <PageLayout>
      <div className="relative overflow-hidden">
        {/* Dekoracyjne tło w prawym górnym rogu – plik: public/BackgroundImage.png */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 z-0 w-[560px] h-[420px] sm:w-[820px] sm:h-[620px] lg:w-[1100px] lg:h-[820px] opacity-30 [mask-image:linear-gradient(to_bottom_left,black_35%,transparent_85%)]"
        >
          <Image
            src="/BackgroundImage.png"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 1100px, (min-width: 640px) 820px, 560px"
            className="object-contain object-right-top"
          />
        </div>

        <div className="relative z-10">
          <PageHeader
            title="Kursy"
            description="Wybierz swoją ścieżkę. Każdy kurs jest darmowy, a nauka przebiega w Twoim tempie. Wyszukaj coś konkretnego albo zawęź katalog kategorią."
          />
          {/* key sprawia, że nowe zapytanie z nagłówka resetuje stan wyszukiwarki katalogu */}
          <CourseCatalog key={initialQuery} courses={courses} initialQuery={initialQuery} />
        </div>
      </div>
    </PageLayout>
  );
}