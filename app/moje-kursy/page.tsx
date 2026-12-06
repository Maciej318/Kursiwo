import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { getCurrentProfile } from '@/utils/auth';
import MyCoursesEmpty from '../Components/MyCoursesEmpty';
import MyCoursesList from '../Components/MyCoursesList';
import PageHeader from '../Components/PageHeader';
import PageLayout from '../Components/PageLayout';
import { getMyCourses } from '../data/queries';

export const metadata: Metadata = {
  title: 'Moje kursy – Kursiwo',
  description: 'Twoje kursy i postępy w nauce.',
};

export default async function MyCoursesPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/logowanie?next=/moje-kursy');

  const enrolled = await getMyCourses(profile.id);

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
            title="Moje kursy"
            description="Tu znajdziesz kursy, na które się zapisałeś, i swój postęp w nauce."
          />

          {enrolled.length > 0 ? <MyCoursesList items={enrolled} /> : <MyCoursesEmpty />}
        </div>
      </div>
    </PageLayout>
  );
}
