interface BrushLabelProps {
  /** Tekst na maźnięciu – maźnięcie rozciąga się do jego długości, więc napis jest zawsze cały widoczny. */
  text: string;
  size?: 'sm' | 'md' | 'lg';
  /** Lekkie przechylenie jak przy szybkim pociągnięciu pędzlem. */
  tilt?: boolean;
  className?: string;
}

const sizes = {
  sm: { box: 'px-6 py-1.5', text: 'text-[11px] sm:text-xs tracking-[0.2em]' },
  md: { box: 'px-8 sm:px-10 py-2.5', text: 'text-sm sm:text-base tracking-[0.2em]' },
  lg: { box: 'px-10 sm:px-12 py-3.5', text: 'text-xl sm:text-2xl tracking-[0.15em]' },
};

/**
 * Biały napis na czerwonym maźnięciu farbą (czyste SVG, bez plików graficznych).
 * Kształt jest rysowany w viewBox i rozciągany na cały element (`preserveAspectRatio="none"`),
 * dzięki czemu tekst zawsze jest wyśrodkowany i mieści się w plamie.
 */
export default function BrushLabel({ text, size = 'md', tilt = true, className = '' }: BrushLabelProps) {
  const s = sizes[size];

  return (
    <span
      className={`relative inline-flex items-center justify-center select-none ${s.box} ${tilt ? '-rotate-2' : ''} ${className}`}
    >
      <svg
        viewBox="0 0 400 90"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        className="absolute inset-0 h-full w-full drop-shadow-[0_3px_4px_rgba(127,29,29,0.25)]"
      >
        {/* cień farby */}
        <path
          d="M8 50 C22 22 70 14 130 18 C200 8 290 20 350 12 C380 10 396 22 394 38 C400 48 392 54 396 64 C392 80 368 82 330 80 C260 86 190 74 120 80 C70 84 28 80 14 70 C6 64 12 58 8 50 Z"
          fill="#7f1d1d"
          opacity="0.28"
          transform="translate(3 4)"
        />
        {/* główna plama */}
        <path
          d="M4 46 C18 18 66 10 126 14 C196 4 286 16 346 8 C376 6 392 18 390 34 C396 44 388 50 392 60 C388 76 364 78 326 76 C256 82 186 70 116 76 C66 80 24 76 10 66 C2 60 8 54 4 46 Z"
          fill="#dc2626"
        />
        {/* ciemniejsza krawędź, w której zebrało się więcej farby */}
        <path
          d="M14 66 C60 76 120 70 190 72 C260 74 330 72 384 62 C382 74 360 78 326 76 C256 82 186 70 116 76 C66 80 28 76 14 66 Z"
          fill="#b91c1c"
          opacity="0.6"
        />
        {/* suchy pędzel: urwane włókna na końcu pociągnięcia */}
        <g fill="#dc2626">
          <path d="M386 20 L399 18 L397 23 L386 25 Z" opacity="0.75" />
          <path d="M388 50 L400 49 L398 53 L388 55 Z" opacity="0.6" />
          <path d="M4 30 L14 27 L13 32 L5 34 Z" opacity="0.6" />
        </g>
        {/* smugi od włosia */}
        <g stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.15">
          <path d="M18 32 C120 24 260 32 380 26" />
          <path d="M12 46 C130 40 270 48 386 42" />
          <path d="M20 60 C140 54 270 62 380 56" />
        </g>
        {/* rozbryzgi */}
        <circle cx="396" cy="10" r="2.6" fill="#dc2626" />
        <circle cx="2" cy="70" r="2" fill="#dc2626" />
        <circle cx="384" cy="86" r="1.8" fill="#dc2626" />
      </svg>
      <span className={`relative whitespace-nowrap text-center font-black uppercase text-white ${s.text}`}>
        {text}
      </span>
    </span>
  );
}
