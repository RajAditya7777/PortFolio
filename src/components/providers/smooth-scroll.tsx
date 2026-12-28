"use client";

import "lenis/dist/lenis.css";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { scrollState } from "@/lib/scroll-state";
import { useIntro } from "./intro-provider";

/** Drives Lenis from GSAP's ticker so scrolling and tweens share one frame loop. */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    const update = (time: number) => {
      // Decays between scroll events, so velocity effects always settle.
      scrollState.velocity *= 0.92;
      const bend = gsap.utils.clamp(-0.14, 0.14, scrollState.velocity * 0.002);
      scrollState.bend += (bend - scrollState.bend) * 0.12;
      lenisRef.current?.lenis?.raf(time * 1000);
    };
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(update);
  }, []);

  return (
    <ReactLenis root ref={lenisRef} options={{ autoRaf: false, anchors: true, stopInertiaOnNavigate: true, lerp: 0.09 }}>
      <ScrollSync />
      {children}
    </ReactLenis>
  );
}

function ScrollSync() {
  const { revealed } = useIntro();
  const lenis = useLenis(({ velocity }) => {
    scrollState.velocity = velocity;
    ScrollTrigger.update();
  });

  useEffect(() => {
    if (revealed) lenis?.start();
    else lenis?.stop();
  }, [lenis, revealed]);

  return null;
}
