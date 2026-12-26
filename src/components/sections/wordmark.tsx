import { site } from "@/config/site";

/**
 * Single-stroke lettering for "Raj", in the order a hand would write it.
 * `pace` is each stroke's share of the writing time. Redraw these if the name changes.
 */
export const STROKES = [
  { id: "r-stem", d: "M92 66 C84 140 70 220 50 300", pace: 1 },
  {
    id: "r-bowl",
    d: "M30 124 C66 58 150 30 196 54 C242 80 206 150 92 184 C130 196 150 300 196 300 C228 300 248 286 257 262",
    pace: 2.6,
  },
  {
    id: "a",
    d: "M374 178 C320 150 258 196 256 254 C254 312 314 312 344 262 C358 238 368 208 376 180 C362 226 350 300 388 300 C424 300 448 238 466 180",
    pace: 2.6,
  },
  { id: "j", d: "M466 180 C450 250 436 330 410 380 C384 424 334 410 348 370 C364 328 470 312 556 226", pace: 2 },
  { id: "j-dot", d: "M488 104 L489 105", pace: 0.3 },
];

export function Wordmark() {
  return (
    // The padding covers the tail of the "j", which hangs past the box, so the name centres on its ink.
    <h1 className="pr-[0.08em] text-[length:min(18.6vw,50svh)] leading-[0.74] font-semibold tracking-[-0.062em] whitespace-nowrap">
      <span className="sr-only">
        {site.firstName} {site.lastName}
      </span>
      <span aria-hidden className="flex items-baseline">
        <span>{site.firstName}</span>
        <svg viewBox="0 0 560 300" className="ml-[0.02em] h-[0.9em] w-auto overflow-visible text-vermilion">
          <g
            transform="translate(56 0) skewX(-11)"
            fill="none"
            stroke="currentColor"
            strokeWidth="35"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {STROKES.map(({ id, d }) => (
              <path key={id} data-stroke d={d} />
            ))}
          </g>
        </svg>
      </span>
    </h1>
  );
}
