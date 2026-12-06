import Link from 'next/link';
import type { ReactNode } from 'react';

interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  className?: string;
}

const base =
  'inline-flex items-center justify-center space-x-3 text-base font-semibold px-7 sm:px-8 py-3.5 sm:py-4 rounded-full transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 focus-visible:ring-offset-2';

const variants = {
  primary: 'bg-red-600 hover:bg-red-700 text-white shadow-md hover:shadow-lg',
  secondary:
    'bg-[#f9f8f3] hover:bg-white text-stone-900 border border-stone-300 hover:border-red-600 hover:text-red-600',
};

/** Przycisk w stylu przycisku z sekcji hero, renderowany jako link nawigacyjny. */
export default function ButtonLink({
  href,
  children,
  variant = 'primary',
  className = '',
}: ButtonLinkProps) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </Link>
  );
}
