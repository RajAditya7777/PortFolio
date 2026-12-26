"use client";

import { useEffect, useRef, useState } from "react";
import { useIntro } from "@/components/providers/intro-provider";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { createPreloader, FLOOD_DURATION } from "@/lib/preloader";

/** Start anyway after this long, for slow networks or missing WebGL. */
const MAX_WAIT_MS = 2500;
/** The name appears behind the droplets while they are still opening. */
const REVEAL_AT = 0.54;

/** Droplets open the ink screen like holes, with the hero already moving behind them. */
export function Intro() {
  const { sceneReady, start, reveal } = useIntro();
  const [timedOut, setTimedOut] = useState(false);
  const [done, setDone] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const canStart = sceneReady || timedOut;

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useGSAP(() => {
    if (!canStart || done || !overlay.current || !canvas.current) return;
    start();

    const preloader = window.matchMedia(MOTION_OK).matches ? createPreloader(canvas.current) : null;
    if (!preloader) {
      reveal();
      gsap.to(overlay.current, { autoAlpha: 0, duration: 0.4, onComplete: () => setDone(true) });
      return;
    }

    const state = { time: 0 };
    preloader.resize();
    preloader.draw(0);
    overlay.current.style.background = "transparent";
    window.addEventListener("resize", preloader.resize);

    gsap
      .timeline({ delay: 0.1, onComplete: () => setDone(true) })
      .to(state, {
        time: FLOOD_DURATION + 0.04,
        duration: FLOOD_DURATION + 0.04,
        ease: "none",
        onUpdate: () => preloader.draw(state.time),
      })
      .call(reveal, undefined, REVEAL_AT);

    return () => window.removeEventListener("resize", preloader.resize);
  }, [canStart]);

  if (done) return null;

  return (
    <div ref={overlay} data-intro aria-hidden className="fixed inset-0 z-40 bg-ink">
      <canvas ref={canvas} className="size-full" />
      <noscript>
        <style>{`[data-intro]{display:none}`}</style>
      </noscript>
    </div>
  );
}
