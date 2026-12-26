import { Script } from "@/components/script";
import type { Stroke } from "@/lib/handwriting";

/** "work", drawn to match the hero's script, in writing order. */
export const STROKES: Stroke[] = [
  { d: "M16 196 C44 166 72 172 64 214 C54 264 50 302 88 300 C128 298 152 240 162 184 C150 240 146 300 184 300 C232 300 262 238 254 176", pace: 2.4 },
  { d: "M254 176 C266 206 296 206 322 192", pace: 0.5 },
  { d: "M396 186 C346 158 302 206 302 252 C302 314 374 312 398 256 C414 216 398 182 366 178 C388 214 440 212 474 176", pace: 2.1 },
  { d: "M474 176 C476 204 508 200 534 192 C516 232 500 300 538 300 C564 300 584 282 604 256", pace: 1.4 },
  { d: "M604 256 C674 210 736 122 730 72 C724 34 690 58 680 112 C668 180 654 242 642 300", pace: 1.7 },
  { d: "M658 244 C686 188 780 160 788 200 C794 238 722 248 682 244 C726 248 728 300 778 300 C812 300 834 280 854 250", pace: 1.7 },
];

export function WorkHeading() {
  return (
    <h2 id="work-title" className="text-[length:min(12.6vw,4rem)] leading-[0.74] font-semibold tracking-[-0.062em] whitespace-nowrap sm:text-[length:min(6.6vw,12svh)]">
      <span className="sr-only">Selected work</span>
      <span aria-hidden className="flex items-baseline">
        <span data-selected>Selected</span>
        <Script strokes={STROKES} width={880} className="ml-[0.1em] h-[0.84em]" />
      </span>
    </h2>
  );
}
