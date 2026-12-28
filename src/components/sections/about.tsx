"use client";

import Image from "next/image";
import { useRef } from "react";
import { site } from "@/config/site";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { EDGE_TILT, scrollState } from "@/lib/scroll-state";

/** The introduction that slides up over the reel. */
export function About() {
  const content = useRef<HTMLDivElement>(null);
  const portrait = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const setSkew = gsap.quickSetter(content.current, "skewY", "deg");
      // The text leans with the edge of the sheet it is printed on.
      const update = () => {
        const slope = (scrollState.bend * EDGE_TILT * window.innerHeight) / window.innerWidth;
        setSkew(gsap.utils.snap(0.001, Math.atan(slope) * (180 / Math.PI)));
      };
      gsap.ticker.add(update);

      gsap
        .timeline({ scrollTrigger: { trigger: portrait.current, start: "top 78%" } })
        .fromTo("[data-panel]", { clipPath: "inset(100% 0% 0% 0% round 10px)" }, { clipPath: "inset(0% 0% 0% 0% round 10px)", duration: 1.2, ease: "expo.inOut" }, 0)
        .fromTo("[data-person]", { yPercent: 104 }, { yPercent: 0, duration: 1.5, ease: "expo.out" }, 0.55);

      return () => gsap.ticker.remove(update);
    });
  }, { scope: content });

  return (
    <section id="about" className="px-[7.6vw] pt-[max(5rem,7.8vw)] pb-[max(6rem,12vw)] sm:pr-[3.5vw] sm:pl-[9.8vw]">
      <div ref={content} className="sm:grid sm:grid-cols-[1fr_23vw] sm:items-end sm:gap-x-[2.8vw]">
        <div>
          <h2 className="mb-5 text-sm leading-none font-semibold tracking-[-0.02em] uppercase sm:mb-[2.4vw] sm:text-base sm:leading-none">
            {site.about.label}
          </h2>
          <p className="text-[8.6vw] leading-[0.95] font-semibold tracking-[-0.045em] text-balance uppercase sm:text-[4.2vw] sm:leading-[0.96] sm:tracking-[-0.04em]">
            {site.about.text}
          </p>
        </div>
        <div ref={portrait} className="relative mt-12 aspect-4/5 overflow-hidden rounded-b-[10px] sm:mt-0">
          <div data-panel className="absolute inset-x-0 top-[17%] bottom-0 rounded-[10px] bg-vermilion" />
          <Image data-person src={site.about.photo.src} alt={site.about.photo.alt} fill sizes="(min-width: 640px) 23vw, 85vw" className="object-cover object-bottom" />
        </div>
      </div>
    </section>
  );
}
