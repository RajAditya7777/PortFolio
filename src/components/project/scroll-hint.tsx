"use client";

import { useEffect, useRef, useState } from "react";

/** Says there is more below, until the page is scrolled. Pressing it scrolls to the first section. */
export function ScrollHint() {
  const button = useRef<HTMLButtonElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const scroller = () => button.current?.closest("[data-sheet]")?.querySelector("[data-scroller]");

  useEffect(() => {
    const element = scroller();
    if (!element) return;
    const onScroll = () => setScrolled(element.scrollTop > 40);
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => element.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div data-detail className="pointer-events-none absolute right-0 bottom-0 left-0 flex h-32 items-end justify-center pb-4 sm:left-auto sm:w-[53vw] sm:pb-[1.6vw]">
      <span aria-hidden className={`absolute inset-0 bg-linear-to-t from-bone from-35% to-transparent transition-opacity duration-500 ${scrolled ? "opacity-0" : ""}`} />
      <button
        ref={button}
        type="button"
        inert={scrolled}
        onClick={() => {
          const element = scroller();
          element?.scrollTo({ top: element.clientHeight * 0.6, behavior: "smooth" });
        }}
        className={`pointer-events-auto relative flex h-10 cursor-pointer items-center gap-2 rounded-full bg-vermilion pr-3 pl-4 text-sm font-semibold tracking-[-0.03em] transition-[translate,opacity,background-color,color] duration-500 ease-out-expo hover:bg-ink hover:text-bone ${scrolled ? "pointer-events-none! translate-y-6 opacity-0" : ""}`}
      >
        Scroll for details
        <svg viewBox="0 0 24 24" className="size-5 overflow-hidden" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <g className="motion-safe:animate-drop">
            <path d="M12 5v14M6 13l6 6 6-6" />
            <path d="M12-19v14M6-11l6 6 6-6" />
          </g>
        </svg>
      </button>
    </div>
  );
}
