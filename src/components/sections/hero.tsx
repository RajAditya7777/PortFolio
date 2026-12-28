"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useIntro } from "@/components/providers/intro-provider";
import { site } from "@/config/site";
import { useVisit } from "@/hooks/use-visit";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { ScrollButton } from "./scroll-button";
import { WaveMark } from "./wave-mark";
import { STROKES, Wordmark } from "./wordmark";

const ConsoleScene = dynamic(() => import("@/components/canvas/console-scene"), { ssr: false });

/** Seconds after the name appears that the pen touches down, and how long it writes. */
const WRITE_DELAY = 0.24;
const WRITE_DURATION = 1.3;

export function Hero() {
  const { revealed, markSceneReady } = useIntro();
  const visit = useVisit();
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.set("[data-stroke]", { autoAlpha: 0, drawSVG: "0%" });
        gsap.set("[data-name], [data-wave]", { autoAlpha: 0 });
        if (!revealed) return;

        // The name is simply there, small and turned away, then swings to the front.
        const entrance = gsap.timeline();
        entrance
          .set("[data-name]", { autoAlpha: 1 })
          .fromTo(
            "[data-name]",
            { scale: 0.74, xPercent: 21, yPercent: 14, rotate: -5, rotateY: 32, rotateX: 14 },
            { scale: 1, xPercent: 0, yPercent: 0, rotate: 0, rotateY: 0, rotateX: 0, duration: 1.7, ease: "expo.out" },
            0,
          )
          .to("[data-wave]", { autoAlpha: 1, duration: 0.5 }, 0.6);

        const total = STROKES.reduce((sum, { pace }) => sum + pace, 0);
        let at = WRITE_DELAY;
        gsap.utils.toArray<SVGPathElement>("[data-stroke]").forEach((stroke, index) => {
          const duration = (STROKES[index].pace / total) * WRITE_DURATION;
          entrance
            .set(stroke, { autoAlpha: 1 }, at)
            .to(stroke, { drawSVG: "100%", duration, ease: "sine.inOut" }, at);
          at += duration;
        });
      });

      gsap.matchMedia().add(`${MOTION_OK} and (pointer: fine)`, () => {
        const options = { duration: 1.1, ease: "power3" };
        const x = gsap.quickTo("[data-pointer]", "xPercent", options);
        const turn = gsap.quickTo("[data-pointer]", "rotateY", options);
        const lean = gsap.quickTo("[data-pointer]", "rotateX", options);
        const onMove = (event: PointerEvent) => {
          const dx = event.clientX / window.innerWidth - 0.5;
          const dy = event.clientY / window.innerHeight - 0.5;
          x(dx * -8);
          turn(dx * 22);
          lean(dy * -14);
        };
        window.addEventListener("pointermove", onMove);
        return () => window.removeEventListener("pointermove", onMove);
      });
    },
    { scope: section, dependencies: [revealed], revertOnUpdate: true },
  );

  return (
    <section ref={section} className="relative h-svh min-h-[34rem]">
      <div className="px-[7.6vw] pt-[max(7.5rem,17.5svh)] landscape:pt-[max(5.5rem,12svh)] [perspective:1100px]">
        <div data-pointer className="[transform-style:preserve-3d]">
          <div data-name className="mx-auto w-fit">
            <Wordmark />
            <p className="mt-[0.9em] ml-[0.4vw] max-w-[46vw] landscape:max-w-[24vw] text-[0.8rem] leading-tight font-semibold tracking-[-0.03em] text-balance uppercase sm:text-sm">
              {site.tagline}
            </p>
          </div>
        </div>
      </div>
      <div data-wave className="absolute bottom-8 left-[max(1.25rem,3.5vw)]">
        <WaveMark />
      </div>
      <div data-wave className="absolute right-[max(1.25rem,3.5vw)] bottom-6">
        <ScrollButton />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[35]">
        <ConsoleScene key={visit} onReady={markSceneReady} />
      </div>
    </section>
  );
}
