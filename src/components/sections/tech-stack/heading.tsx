import { Script } from "@/components/script";
import type { Stroke } from "@/lib/handwriting";

/** Single-stroke lettering for "stack", drawn to match the hero's script, in writing order. */
export const STROKES: Stroke[] = [
  { d: "M14 288 C58 268 96 222 110 172 C118 214 158 236 150 272 C142 308 82 310 62 278", pace: 1.6 },
  { d: "M150 272 C188 252 226 160 246 66 C228 140 202 222 206 266 C210 306 252 304 278 264", pace: 2 },
  {
    d: "M424 178 C370 150 308 196 306 254 C304 312 364 312 394 262 C408 238 418 208 426 180 C412 226 400 300 438 300 C466 300 488 282 506 256",
    pace: 2.2,
  },
  { d: "M612 204 C596 164 520 172 508 240 C498 312 576 318 630 256", pace: 1.4 },
  { d: "M630 256 C700 210 762 122 756 72 C750 34 716 58 706 112 C694 180 680 242 668 300", pace: 1.8 },
  { d: "M684 244 C712 188 806 160 814 200 C820 238 748 248 708 244 C752 248 754 300 804 300 C838 300 860 280 880 250", pace: 1.8 },
  { d: "M176 146 L312 138", pace: 0.6 },
];

export function StackHeading() {
  return (
    <h2 id="stack-title" className="w-fit text-[length:min(18.4vw,8rem)] leading-[0.74] font-semibold tracking-[-0.062em] sm:text-[length:min(12.4vw,24svh)]">
      <span className="sr-only">Tech stack</span>
      <span aria-hidden className="flex items-baseline sm:block">
        <span data-tech className="block w-fit origin-bottom-left">
          Tech
        </span>
        <Script strokes={STROKES} width={900} className="ml-[0.06em] h-[0.84em] sm:mt-[0.06em] sm:ml-[0.14em]" />
      </span>
    </h2>
  );
}
