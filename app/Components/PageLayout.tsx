import type { ReactNode } from 'react';
import { getCurrentProfile } from '@/utils/auth';
import { ROLES } from '../data/constants';
import Footer from './Footer';
import LeftHeader from './LeftHeader';
import SearchSection from './SearchSection';

/**
 * Wspólny układ strony (panel boczny + nagłówek z wyszukiwarką + stopka).
 * Pobiera zalogowanego użytkownika, żeby nagłówek i menu pokazały właściwe przyciski.
 */
export default async function PageLayout({ children }: { children: ReactNode }) {
  const profile = await getCurrentProfile();

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-[#f6f4ee] font-sans antialiased text-stone-800">
      <LeftHeader isTeacher={profile?.role === ROLES.teacher} isAdmin={profile?.role === ROLES.admin} />

      <div className="flex-1 flex flex-col min-w-0">
        <SearchSection profile={profile} />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
