import type { ReactNode } from 'react';
import PaintStroke from './PaintStroke';

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  className?: string;
}

/** Nagłówek podstrony: maźnięcie + tytuł (h1) + krótkie wprowadzenie. */
export default function PageHeader({ title, description, className = '' }: PageHeaderProps) {
  return (
    <header className={`mx-4 sm:mx-8 pt-4 sm:pt-6 ${className}`}>
      <div className="flex items-center space-x-2">
        <PaintStroke />
        <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">{title}</h1>
      </div>
      {description && (
        <p className="mt-3 max-w-2xl text-stone-700 text-sm sm:text-base lg:text-lg leading-relaxed font-medium">
          {description}
        </p>
      )}
    </header>
  );
}
