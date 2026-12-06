import type { ReactNode } from 'react';
import Image from 'next/image';
import PageLayout from './PageLayout';
import PaintStroke from './PaintStroke';

interface AuthShellProps {
  title: string;
  description: string;
  tagline: string;
  subtagline: string;
  children: ReactNode;
}

/** Wspólny wygląd stron logowania i rejestracji (grafika po lewej, formularz po prawej). */
export default function AuthShell({ title, description, tagline, subtagline, children }: AuthShellProps) {
  return (
    <PageLayout>
      <section className="mx-4 sm:mx-8 my-6 sm:my-10 grid overflow-hidden rounded-2xl border border-stone-200/60 shadow-sm lg:grid-cols-2 bg-[#f9f8f3]">
        <div className="relative hidden lg:flex flex-col items-center justify-center p-10 min-h-[460px] overflow-hidden">
          <Image src="/HeroBg.png" alt="" fill sizes="(min-width: 1024px) 40vw, 0px" className="object-cover object-center" />
          <div className="absolute inset-0 bg-[#f0ece1]/70" />
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="relative w-60 h-60 animate-float-soft">
              <Image src="/MainLogo.png" alt="Kura Kursiwo" fill sizes="240px" className="object-contain drop-shadow-xl" />
            </div>
            <p className="mt-4 text-xl font-black text-stone-900">{tagline}</p>
            <p className="mt-1 text-sm text-stone-700 max-w-xs">{subtagline}</p>
          </div>
        </div>

        <div className="p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="flex items-center space-x-2 mb-2">
            <PaintStroke />
            <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">{title}</h1>
          </div>
          <p className="text-stone-600 text-sm sm:text-base mb-6">{description}</p>
          {children}
        </div>
      </section>
    </PageLayout>
  );
}
