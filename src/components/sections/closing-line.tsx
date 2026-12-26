"use client";

import { useRef } from "react";
import { SheetEdge } from "@/components/sheet-edge";
import { site } from "@/config/site";
import { useInView } from "@/hooks/use-in-view";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/** Height of the line's centre on screen, in screen heights, when its last letter has arrived. */
const ARRIVES_AT = 0.24;
/** Where the end of the line is by then, in screen widths. */
const ENDS_AT = 0.84;

/**
 * Height of a letter against its line, both in em: it enters high, drops just below the line
 * and settles. `inside` is how far it has come in from the right edge.
 */
const settle = (inside: number) => (1.9 * inside - 0.75) * Math.exp(-2.1 * inside);

/** One huge line between the projects and the footer. The scroll pulls it in from the right. */
export function ClosingLine() {
  const section = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const inView = useInView(section);

  useGSAP(
    () => {
      if (!inView) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        const root = section.current;
        const text = line.current;
        if (!root || !text) return;
        const letters = gsap.utils.toArray<HTMLElement>("[data-letter]");
        let offsets: number[] = [];
        let width = 0;
        let em = 1;

        const measure = () => {
          offsets = letters.map((letter) => letter.offsetLeft);
          width = text.offsetWidth;
          em = parseFloat(getComputedStyle(text).fontSize);
        };
        const update = () => {
          const screenWidth = root.clientWidth;
          const screenHeight = window.innerHeight;
          const { top, height } = root.getBoundingClientRect();
          const from = screenHeight + em / 2;
          const progress = Math.max(0, (from - (top + height / 2)) / (from - ARRIVES_AT * screenHeight));
          const x = gsap.utils.interpolate(screenWidth, ENDS_AT * screenWidth - width, progress);

          text.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
          letters.forEach((letter, index) => {
            const y = settle(Math.max(0, (screenWidth - x - offsets[index]) / em));
            letter.style.transform = `translate3d(0, ${y.toFixed(4)}em, 0) rotate(${(y * 14).toFixed(2)}deg)`;
          });
        };

        // Also runs when the font arrives, because that changes the width.
        const resize = new ResizeObserver(measure);
        resize.observe(text);
        measure();
        update();
        gsap.ticker.add(update);
        return () => {
          resize.disconnect();
          gsap.ticker.remove(update);
        };
      });
    },
    { scope: section, dependencies: [inView], revertOnUpdate: true },
  );

  return (
    <section ref={section} className="relative flex h-svh items-center overflow-x-clip bg-bone">
      <SheetEdge className="bg-bone" />
      <h2 className="text-[25vw] leading-none font-semibold tracking-[-0.06em] motion-safe:whitespace-nowrap motion-reduce:px-[7.6vw] motion-reduce:text-[13vw] sm:text-[15.5vw]">
        <span className="sr-only">{site.closingLine}</span>
        <span ref={line} aria-hidden className="relative block w-max max-w-none motion-reduce:w-auto">
          {site.closingLine.split(" ").map((word, index) => (
            <span key={index}>
              {index > 0 && " "}
              <span className="inline-block whitespace-nowrap">
                {[...word].map((letter, position) => (
                  <span key={position} data-letter className="inline-block">
                    {letter}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </span>
      </h2>
    </section>
  );
}
