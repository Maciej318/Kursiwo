import Image from 'next/image';
import type { ReactNode } from 'react';

interface CtaBandProps {
  title: string;
  text: string;
  children: ReactNode;
}

/** Ciemny pas z tłem `Info.png` (ten sam motyw co InformationSection) z wezwaniem do działania. */
export default function CtaBand({ title, text, children }: CtaBandProps) {
  return (
    <section className="relative mx-4 sm:mx-8 my-6 sm:my-8 flex items-center px-6 sm:px-10 lg:px-12 py-10">
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <filter id="cta-rough-edge" x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" seed="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <div className="absolute inset-0 overflow-hidden" style={{ filter: 'url(#cta-rough-edge)' }}>
        <div className="absolute inset-[-6px]">
          <Image src="/Info.png" alt="" fill sizes="100vw" className="object-cover object-center" />
          <div className="absolute inset-0 bg-black/25" />
          <div className="absolute inset-0 bg-stone-800/65" />
        </div>
      </div>

      <div className="relative z-10 w-full max-w-2xl mx-auto text-center">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-3">{title}</h2>
        <p className="text-stone-200 text-sm sm:text-base leading-relaxed mb-7">{text}</p>
        {children}
      </div>
    </section>
  );
}
