"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { EDGE_TILT, scrollState } from "@/lib/scroll-state";

/** The top edge of a section that slides over another. It tilts with the scroll, like the reel's. */
export function SheetEdge({ className }: { className: string }) {
  const edge = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const element = edge.current;
      if (!element) return;
      const update = () => {
        const rise = scrollState.bend * EDGE_TILT * window.innerHeight;
        const height = Math.abs(rise);
        element.style.height = `${(height + 1).toFixed(1)}px`;
        element.style.clipPath = rise > 0 ? "polygon(0 0, 100% 100%, 0 100%)" : "polygon(100% 0, 100% 100%, 0 100%)";
      };
      gsap.ticker.add(update);
      return () => gsap.ticker.remove(update);
    });
  });

  return <div ref={edge} aria-hidden className={`absolute inset-x-0 bottom-full -mb-px h-0 ${className}`} />;
}
