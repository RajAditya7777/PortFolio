import type { Stroke } from "@/lib/handwriting";

type ScriptProps = { strokes: Stroke[]; width: number; className?: string };

/** Single-stroke handwriting in the accent colour. Animate it with write(). */
export function Script({ strokes, width, className = "" }: ScriptProps) {
  return (
    <svg viewBox={`0 30 ${width} 290`} className={`w-auto overflow-visible text-vermilion ${className}`} aria-hidden>
      <g
        transform="translate(56 0) skewX(-11)"
        fill="none"
        stroke="currentColor"
        strokeWidth="35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {strokes.map(({ d }) => (
          <path key={d} data-pen d={d} />
        ))}
      </g>
    </svg>
  );
}
