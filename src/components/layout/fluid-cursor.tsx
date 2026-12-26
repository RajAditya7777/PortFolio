"use client";

import { useRef } from "react";
import { useIntro } from "@/components/providers/intro-provider";
import { colors, toRgb } from "@/lib/colors";
import { createFluid } from "@/lib/fluid";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

const BONE = toRgb(colors.bone);
const VERMILION = toRgb(colors.vermilion);
const IDLE_SECONDS = 5;
/** Size of the ink as a fraction of the screen height: over the page, and over the footer. */
const PAGE_RADIUS = 0.018;
const FOOTER_RADIUS = 0.075;

/** Ink that trails the pointer. Difference blending makes it invert whatever it crosses. */
export function FluidCursor() {
  const { revealed } = useIntro();
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      if (!revealed) return;
      gsap.matchMedia().add(`${MOTION_OK} and (pointer: fine)`, () => {
        const element = canvas.current;
        const fluid = element && createFluid(element);
        if (!element || !fluid) return;

        const footer = document.querySelector("[data-fluid='accent']");
        const target = { x: 0.5, y: 0.5 };
        const pen = { x: 0.5, y: 0.5 };
        let started = false;
        let idle = 0;
        let radius = PAGE_RADIUS;

        const onMove = (event: PointerEvent) => {
          target.x = event.clientX / window.innerWidth;
          target.y = 1 - event.clientY / window.innerHeight;
          idle = 0;
          if (!started) Object.assign(pen, target);
          started = true;
        };

        const update = (_time: number, deltaMs: number) => {
          if (!started || idle > IDLE_SECONDS) return;
          const dt = Math.min(Math.max(deltaMs / 1000, 0.004), 0.033);
          idle += dt;

          const split = footer ? 1 - footer.getBoundingClientRect().top / window.innerHeight : -1;
          const wide = target.y < split;
          radius += ((wide ? FOOTER_RADIUS : PAGE_RADIUS) - radius) * (1 - Math.exp(-dt * 6));

          const from = { ...pen };
          const follow = 1 - Math.exp(-dt * 22);
          pen.x += (target.x - pen.x) * follow;
          pen.y += (target.y - pen.y) * follow;

          const moving = Math.hypot(pen.x - from.x, pen.y - from.y) > 0.0004;
          if (moving || !wide) fluid.stir(from, pen, dt, radius);
          fluid.step(dt);
          fluid.draw(BONE, VERMILION, split);
        };

        fluid.resize();
        window.addEventListener("resize", fluid.resize);
        window.addEventListener("pointermove", onMove);
        gsap.ticker.add(update);
        return () => {
          gsap.ticker.remove(update);
          window.removeEventListener("resize", fluid.resize);
          window.removeEventListener("pointermove", onMove);
        };
      });
    },
    { dependencies: [revealed] },
  );

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 size-full mix-blend-difference"
    />
  );
}
