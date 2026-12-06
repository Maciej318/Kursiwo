'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, BookOpen, Bookmark, Users, HelpCircle, Presentation, ShieldCheck } from 'lucide-react';

const menuItems = [
  { name: 'Strona główna', href: '/', icon: Home },
  { name: 'Kursy', href: '/kursy', icon: BookOpen },
  { name: 'Moje kursy', href: '/moje-kursy', icon: Bookmark },
  { name: 'O nas', href: '/o-nas', icon: Users },
  { name: 'FAQ', href: '/faq', icon: HelpCircle },
];


const PaintHamburger = () => (
  <svg viewBox="0 0 40 32" className="w-9 h-8" fill="#dc2626" aria-hidden="true">
    <g filter="url(#paint-rough)">
      <path d="M3 7 C 12 4, 26 5, 37 6 L 36 9 C 26 10, 12 10, 4 11 Z" />
      <path d="M5 16 C 14 14, 24 15, 35 14.5 L 34 18 C 24 18.5, 14 19, 6 20 Z" />
      <path d="M3 25 C 12 23, 26 24, 37 23 L 36 27 C 26 28, 12 28.5, 4 29.5 Z" />
    </g>
  </svg>
);


const PaintClose = () => (
  <svg viewBox="0 0 40 40" className="w-8 h-8" fill="#dc2626" aria-hidden="true">
    <g filter="url(#paint-rough)">
      <path d="M5 5 C 12 11, 22 21, 35 33 L 32 36 C 20 26, 12 18, 3 8 Z" />
      <path d="M34 4 C 28 12, 16 24, 5 35 L 8 37 C 18 28, 28 18, 37 7 Z" />
    </g>
  </svg>
);

export default function LeftHeader({ isTeacher = false, isAdmin = false }: { isTeacher?: boolean; isAdmin?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const extra = [
    ...(isTeacher ? [{ name: 'Panel nauczyciela', href: '/panel-nauczyciela', icon: Presentation }] : []),
    ...(isAdmin ? [{ name: 'Panel admina', href: '/panel-admina', icon: ShieldCheck }] : []),
  ];
  const items = [...menuItems.slice(0, 3), ...extra, ...menuItems.slice(3)];

  return (
    <>
      
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id="paint-rough" x="-5%" y="-30%" width="110%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="7" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

     
      <div className="md:hidden sticky top-0 z-40 h-14 px-4 flex items-center justify-between bg-[#EDE6DA] border-b border-stone-300">
        <Link href="/" aria-label="Kursiwo – strona główna">
          <Image src="/MainLogo.png" alt="Logo Kursiwo" width={40} height={40} className="object-contain" />
        </Link>
        <button
          onClick={() => setOpen(true)}
          aria-label="Otwórz menu"
          aria-expanded={open}
          className="p-1"
        >
          <PaintHamburger />
        </button>
      </div>

      
      <div
        onClick={() => setOpen(false)}
        className={`md:hidden fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto transform transition-transform duration-300 ease-out
          ${open ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0 md:sticky md:top-0 md:z-auto md:h-screen md:overflow-y-auto md:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
          bg-[#EDE6DA] border-r border-stone-300 flex flex-col justify-between select-none`}
      >
        
        <button
          onClick={() => setOpen(false)}
          aria-label="Zamknij menu"
          className="md:hidden absolute top-3 right-3 z-20 p-1"
        >
          <PaintClose />
        </button>

        <div>
          
          <Link
            href="/"
            aria-label="Kursiwo – strona główna"
            onClick={() => setOpen(false)}
            className="flex flex-col items-center mb-6 pt-6 px-6"
          >
            <Image
              src="/MainLogo.png"
              alt="Logo Kursiwo"
              width={160}
              height={160}
              priority
              className="w-32 h-auto object-contain"
            />
            <Image
              src="/NameKursiwo.png"
              alt="Kursiwo"
              width={200}
              height={60}
              priority
              className="w-40 h-auto object-contain mt-2"
            />
          </Link>

         
          <nav aria-label="Menu główne" className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center space-x-3 px-6 py-3.5 text-sm font-medium transition-colors relative ${
                    active
                      ? 'text-red-600 font-semibold'
                      : 'text-stone-700 hover:text-red-600'
                  }`}
                >
                  {active && (
                    <div className="absolute left-0 top-0 h-full w-1.5 bg-red-600 rounded-r-md"></div>
                  )}
                  <Icon className={`w-5 h-5 ${active ? 'text-red-600' : 'text-stone-600'}`} aria-hidden="true" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          
          <div className="relative w-full mt-4">
            <Image
              src="/LeftHeader.png"
              alt="Grafika japońska"
              width={256}
              height={400}
              className="w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#EDE6DA] via-[#EDE6DA]/70 to-transparent backdrop-blur-[1px]" />
          </div>
        </div>

        
        <div className="relative z-10 px-6 pt-4 pb-8 text-left">
          <svg viewBox="0 0 160 24" className="w-40 h-6 mb-3 -ml-1" aria-hidden="true">
            <g filter="url(#paint-rough)" fill="#dc2626">
              <path d="M3 13 C 20 7, 50 5, 90 7 C 120 8, 142 6, 157 9 L 154 12 C 140 11, 118 13, 92 13 C 60 14, 30 16, 6 17 Z" />
              <path d="M14 15 C 45 12, 85 13, 125 12 C 138 12, 147 13, 152 14 L 148 16 C 125 16, 90 17, 55 18 C 38 18.5, 24 19, 16 19 Z" opacity="0.85" />
              <path d="M150 8 L 158 8.5 L 156 10 L 149 10.5 Z" opacity="0.7" />
              <path d="M1 14 L 8 12.5 L 9 15 L 2 16.5 Z" opacity="0.7" />
            </g>
          </svg>
          <p className="text-lg text-stone-800 font-normal leading-snug whitespace-nowrap">
            Ucz się<br />na własnych zasadach.
          </p>
        </div>
      </aside>
    </>
  );
}