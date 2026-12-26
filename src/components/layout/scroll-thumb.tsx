"use client";

import { useLenis } from "lenis/react";
import { useRef } from "react";

/** Replaces the native scrollbar with a slim floating thumb. */
export function ScrollThumb() {
  const thumb = useRef<HTMLDivElement>(null);

  useLenis(({ scroll, limit }) => {
    if (!thumb.current) return;
    const { innerHeight } = window;
    const height = (innerHeight * innerHeight) / (limit + innerHeight);
    thumb.current.style.height = `${height}px`;
    thumb.current.style.transform = `translateY(${(scroll / Math.max(limit, 1)) * (innerHeight - height)}px)`;
  });

  return (
    <div
      ref={thumb}
      aria-hidden
      className="pointer-events-none fixed top-0 right-0.5 z-50 w-1.5 rounded-full bg-bone mix-blend-difference"
    />
  );
}
