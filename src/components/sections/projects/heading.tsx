import { Script } from "@/components/script";
import type { Stroke } from "@/lib/handwriting";

/** "projects", drawn to match the hero's script, in writing order. */
export const STROKES: Stroke[] = [
  { d: "M8 252 C40 232 62 204 72 172 C60 240 44 330 28 392", pace: 1.3 },
  { d: "M56 246 C80 176 170 152 172 222 C174 292 100 318 60 282 C110 316 190 262 236 176", pace: 2 },
  { d: "M236 176 C238 204 270 200 296 192 C278 232 262 300 300 300 C326 300 346 282 366 256", pace: 1.3 },
  { d: "M466 186 C416 158 372 206 372 252 C372 314 444 312 468 256 C484 216 468 182 436 178 C458 214 510 212 544 176", pace: 2 },
  { d: "M544 176 C528 246 514 330 488 380 C462 424 412 410 426 370 C442 328 540 312 610 240", pace: 1.9 },
  { d: "M610 240 C668 232 706 204 692 182 C674 160 622 196 622 248 C622 312 694 312 736 256", pace: 1.6 },
  { d: "M848 204 C832 164 756 172 744 240 C734 312 812 318 866 256", pace: 1.4 },
  { d: "M866 256 C904 236 942 160 962 66 C944 140 918 222 922 266 C926 306 968 304 994 264", pace: 1.9 },
  { d: "M994 264 C1030 240 1048 206 1056 172 C1064 214 1104 236 1096 272 C1088 308 1028 310 1008 278", pace: 1.5 },
  { d: "M566 100 L567 101", pace: 0.3 },
  { d: "M892 146 L1028 138", pace: 0.5 },
];

export function WorkHeading() {
  return (
    <h2 id="work-title" className="text-[length:min(10.4vw,4rem)] leading-[0.74] font-semibold tracking-[-0.062em] whitespace-nowrap sm:text-[length:min(6.6vw,12svh)]">
      <span className="sr-only">Major projects</span>
      <span aria-hidden className="flex items-baseline">
        <span data-selected>Major</span>
        <Script strokes={STROKES} width={1150} className="ml-[0.1em] h-[0.84em]" />
      </span>
    </h2>
  );
}
