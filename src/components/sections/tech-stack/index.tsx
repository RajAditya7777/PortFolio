"use client";

import { useEffect, useRef, useState } from "react";
import type { Tech } from "@/config/stack";
import { useInView } from "@/hooks/use-in-view";
import { gsap, MOTION_OK, MOTION_REDUCED, useGSAP } from "@/lib/gsap";
import { write } from "@/lib/handwriting";
import { Card } from "./card";
import { accent, CENTRE, COLUMNS, line, place, slotOf } from "./card-path";
import { StackHeading, STROKES } from "./heading";

/** Seconds from one automatic step to the next, travel included. */
const INTERVAL = 3.2;
const TRAVEL = 1.25;
/** The centre leads and the sides follow, so the pile moves like loose cards. */
const LAG = [0.07, 0.12, 0];
const WRITE_DURATION = 1.5;
/** How far each column drifts with the pointer, in pixels. */
const DRIFT = [16, 26, -12];

/** Draws every card and name for the current state. Runs on each frame of a move. */
function createStage(root: HTMLElement, count: number) {
  const cards = COLUMNS.map((_, column) => gsap.utils.toArray<HTMLElement>(`[data-column="${column}"]`, root));
  const accents = gsap.utils.toArray<HTMLElement>("[data-accent]", root);
  const names = gsap.utils.toArray<HTMLElement>("[data-tech-name]", root);
  const columns = COLUMNS.map(() => ({ progress: 0 }));
  const deal = { spread: 1 };

  const draw = () => {
    COLUMNS.forEach((column, columnIndex) => {
      cards[columnIndex].forEach((card, index) => {
        const slot = slotOf(column, index, columns[columnIndex].progress, count);
        Object.assign(card.style, place(column, slot, deal.spread));
        if (columnIndex !== CENTRE) return;
        accents[index].style.clipPath = accent(slot);
        names[index].style.transform = line(slot);
      });
    });
  };
  return { columns, deal, draw };
}

type ArrowButtonProps = { label: string; flip?: boolean; onClick: () => void; children?: React.ReactNode };

function ArrowButton({ label, flip, onClick, children }: ArrowButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="group relative grid h-14 w-14 cursor-pointer sm:w-20 place-items-center overflow-hidden rounded-full border-2 border-current transition-colors duration-200 hover:bg-ink hover:text-bone active:bg-vermilion active:text-ink"
    >
      {children}
      <svg
        viewBox="0 0 24 24"
        className={`relative size-6 transition-transform duration-500 ease-out-expo ${flip ? "-scale-x-100 group-hover:-translate-x-1" : "group-hover:translate-x-1"}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        aria-hidden
      >
        <path d="M3 12h17M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/**
 * Printed cards that shuffle through scattered places. The one in the centre takes the accent
 * colour and is named on the left. It runs by itself until an arrow is pressed.
 */
export function TechStack({ items }: { items: Tech[] }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<ReturnType<typeof createStage> | null>(null);
  const inView = useInView(section);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const count = items.length;
  const current = gsap.utils.wrap(0, count, step);

  useGSAP(
    () => {
      const root = section.current;
      if (!root) return;
      const { deal, draw } = (stage.current = createStage(root, count));

      gsap.matchMedia().add(MOTION_OK, () => {
        deal.spread = 0;
        draw();

        // The heading lands and is written while the pile is dealt out.
        const entrance = gsap.timeline({ scrollTrigger: { trigger: root, start: "top 55%", once: true } });
        entrance
          .from("[data-tech]", { yPercent: 60, rotate: 7, autoAlpha: 0, duration: 1.2, ease: "expo.out" }, 0)
          .from("[data-readout]", { y: 40, autoAlpha: 0, duration: 1.2, ease: "expo.out" }, 0.35)
          .to(deal, { spread: 1, duration: 1.7, ease: "expo.out", onUpdate: draw }, 0.1);

        write(entrance, gsap.utils.toArray<SVGPathElement>("[data-pen]"), STROKES, 0.3, WRITE_DURATION);

        return () => {
          deal.spread = 1;
          draw();
        };
      });

      gsap.matchMedia().add(`${MOTION_OK} and (pointer: fine)`, () => {
        const options = { duration: 1.2, ease: "power3" };
        const layers = gsap.utils.toArray<HTMLElement>("[data-layer]").map((layer) => ({
          x: gsap.quickTo(layer, "x", options),
          y: gsap.quickTo(layer, "y", options),
        }));
        const onMove = (event: PointerEvent) => {
          const dx = (event.clientX / window.innerWidth) * 2 - 1;
          const dy = (event.clientY / window.innerHeight) * 2 - 1;
          layers.forEach(({ x, y }, index) => {
            x(dx * DRIFT[index]);
            y(dy * DRIFT[index]);
          });
        };
        root.addEventListener("pointermove", onMove);
        return () => root.removeEventListener("pointermove", onMove);
      });
    },
    { scope: section, dependencies: [count], revertOnUpdate: true },
  );

  useEffect(() => {
    if (!auto || !inView || matchMedia(MOTION_REDUCED).matches) return;
    const timer = setInterval(() => setStep((value) => value + 1), INTERVAL * 1000);
    return () => clearInterval(timer);
  }, [auto, inView]);

  useEffect(() => {
    if (!stage.current) return;
    const { columns, draw } = stage.current;
    const still = matchMedia(MOTION_REDUCED).matches;
    const tween = gsap.to(columns, {
      progress: step,
      duration: still ? 0 : TRAVEL,
      ease: "power4.inOut",
      stagger: (index: number) => (still ? 0 : LAG[index]),
      onUpdate: draw,
    });
    return () => {
      tween.kill();
    };
  }, [step, count]);

  const go = (change: number) => {
    setAuto(false);
    setStep((value) => value + change);
  };

  return (
    <section
      ref={section}
      aria-labelledby="stack-title"
      className="isolate flex h-svh max-h-[54rem] min-h-[34rem] flex-col overflow-x-clip px-[7.6vw] pt-24 pb-8 [--card:min(50vw,25svh)] sm:h-svh sm:max-h-none sm:flex-row sm:py-0 sm:min-h-[36rem] sm:items-center sm:px-[9.8vw] sm:[--card:min(19.5vw,37svh)]"
    >
      <svg className="absolute size-0" aria-hidden>
        {items.map(({ name, logo }, index) => (
          <symbol key={name} id={`tech-${index}`} viewBox="0 0 24 24">
            <path d={logo} />
          </symbol>
        ))}
      </svg>

      <div className="contents sm:relative sm:z-10 sm:block sm:w-[36vw]">
        <StackHeading />

        <div data-readout className="order-1 flex items-center justify-between gap-4 sm:mt-[min(4.4vw,8svh)] sm:block">
          <div aria-hidden className="relative h-[4rem] flex-1 overflow-hidden sm:h-[min(5.4vw,10.5svh)]">
            {items.map(({ name, kind }, index) => (
              <div
                key={name}
                data-tech-name
                className="absolute inset-0"
                style={{ transform: line(slotOf(COLUMNS[CENTRE], index, 0, count)) }}
              >
                <p className="text-[2rem] leading-[1.1] sm:leading-none font-semibold tracking-[-0.05em] whitespace-nowrap sm:text-[length:min(3.3vw,6.4svh)]">
                  {name}
                </p>
                <p className="mt-1.5 text-base leading-tight font-medium tracking-[-0.02em] text-stone sm:text-[length:max(1rem,min(1.2vw,2.3svh))]">
                  {kind}
                </p>
              </div>
            ))}
          </div>
          <p aria-live={auto ? "off" : "polite"} className="sr-only">
            {items[current].name}, {items[current].kind}
          </p>
          <div className="flex items-center gap-2 sm:mt-5">
            <ArrowButton label="Previous technology" flip onClick={() => go(-1)} />
            <ArrowButton label="Next technology" onClick={() => go(1)}>
              {auto && inView && (
                <span
                  key={step}
                  className="absolute inset-0 origin-left animate-fill bg-ink/12 motion-reduce:hidden"
                  style={{ animationDuration: `${INTERVAL}s` }}
                />
              )}
            </ArrowButton>
            <p aria-hidden className="ml-4 hidden text-base font-semibold tracking-[-0.03em] tabular-nums sm:block">
              {current + 1} <span className="text-stone">/ {count}</span>
            </p>
          </div>
        </div>
      </div>

      <div aria-hidden className="pointer-events-none relative -mx-[7.6vw] mt-2 mb-4 min-h-0 flex-1 overflow-clip mask-y-from-92% mask-y-to-100% sm:mx-0 sm:my-0 sm:h-full sm:overflow-visible sm:mask-none">
        <div className="absolute top-1/2 left-1/2 sm:left-[56%]">
          {COLUMNS.map((column, columnIndex) => (
            <div key={columnIndex} data-layer className="absolute">
              {items.map((tech, index) => {
                const slot = slotOf(column, index, 0, count);
                return (
                  <Card
                    key={tech.name}
                    tech={tech}
                    index={index}
                    column={columnIndex}
                    dark={index % 2 === Number(columnIndex !== CENTRE)}
                    slot={columnIndex === CENTRE ? slot : undefined}
                    style={place(column, slot)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
