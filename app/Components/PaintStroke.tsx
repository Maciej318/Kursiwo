/** Czerwone maźnięcie pędzlem obok nagłówków sekcji (wydzielone z CourseSection). */
export default function PaintStroke() {
  return (
    <svg
      viewBox="0 0 72 48"
      className="w-12 h-8 sm:w-[72px] sm:h-12 shrink-0"
      aria-hidden="true"
    >
      <defs>
        <filter id="course-paint-rough" x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="3" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter="url(#course-paint-rough)" fill="#dc2626">
        <path d="M4 20 C 16 10, 40 8, 66 13 L 64 30 C 44 34, 20 36, 6 38 Z" />
        <path d="M8 30 C 24 26, 46 27, 62 24 L 61 32 C 44 36, 24 38, 10 40 Z" opacity="0.8" />
        <path d="M62 12 L 70 11 L 69 18 L 63 19 Z" opacity="0.7" />
        <path d="M1 24 L 7 22 L 8 32 L 2 33 Z" opacity="0.7" />
      </g>
    </svg>
  );
}
