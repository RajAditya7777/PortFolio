"use client";

import { useRef } from "react";
import { site } from "@/config/site";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { EDGE_TILT, scrollState } from "@/lib/scroll-state";

/** The introduction that slides up over the reel. */
export function About() {
  const content = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const setSkew = gsap.quickSetter(content.current, "skewY", "deg");
      // The text leans with the edge of the sheet it is printed on.
      const update = () => {
        const slope = (scrollState.bend * EDGE_TILT * window.innerHeight) / window.innerWidth;
        setSkew(gsap.utils.snap(0.001, Math.atan(slope) * (180 / Math.PI)));
      };
      gsap.ticker.add(update);
      return () => gsap.ticker.remove(update);
    });
  });

  return (
    <section id="about" className="px-[7.6vw] pt-[max(5rem,7.8vw)] pb-[max(6rem,12vw)] sm:px-[9.8vw]">
      <div ref={content} className="relative">
        <h2 className="mb-5 text-sm leading-none font-semibold tracking-[-0.02em] uppercase sm:absolute sm:top-[1.2vw] sm:left-0 sm:mb-0 sm:text-base sm:leading-none">
          {site.about.label}
        </h2>
        <p className="text-[9.4vw] leading-[0.88] font-semibold tracking-[-0.055em] uppercase sm:indent-[23.5vw] sm:text-[5vw] sm:leading-[0.83]">
          {site.about.text}
        </p>
      </div>
    </section>
  );
}
