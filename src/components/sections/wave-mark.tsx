"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

const COLUMNS = 7;

/** Two rows of dots weaving past each other in the corner of the hero. */
export function WaveMark() {
  const svg = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const strands = [1, -1].map((side) => ({
          side,
          line: svg.current?.querySelector(`[data-strand="${side}"]`),
        }));
        const update = (time: number) => {
          for (const { side, line } of strands) {
            const points = Array.from({ length: COLUMNS }, (_, i) => {
              const y = 16 + side * Math.sin(time * 2.4 + i * 1.05) * 10;
              return `${6 + i * 10} ${y.toFixed(1)}`;
            });
            line?.setAttribute("d", points.map((point) => `M${point}h.01`).join(""));
          }
        };
        gsap.ticker.add(update);
        return () => gsap.ticker.remove(update);
      });
    },
    { scope: svg },
  );

  return (
    <svg ref={svg} viewBox="0 0 72 32" className="h-8 w-auto" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round">
        <path data-strand="1" d="M6 16h.01M26 24h.01M46 8h.01M66 16h.01" />
        <path data-strand="-1" d="M16 8h.01M36 16h.01M56 24h.01" />
      </g>
    </svg>
  );
}
