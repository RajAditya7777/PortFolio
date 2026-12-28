"use client";

import { useRef, type Ref } from "react";
import { gsap, MOTION_REDUCED, useGSAP } from "@/lib/gsap";

/** Clear white glass. It dims what is behind it a little, so the label also reads on pale scenes. */
const glass = "place-items-center rounded-full bg-white/30 text-white ring-1 ring-white/60 backdrop-blur-md backdrop-brightness-[0.6] [text-shadow:0_1px_6px_rgb(0_0_0/0.35)]";

const Triangle = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" aria-hidden>
    <path d="M8 5.5 18.5 12 8 18.5Z" />
  </svg>
);

/** Covers the reel. A play badge fades in at the centre of the film while the pointer is over it. */
export function PlayButton({ buttonRef, onPlay }: { buttonRef: Ref<HTMLButtonElement>; onPlay: () => void }) {
  const area = useRef<HTMLSpanElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  /** The pointer is over the reel, or the keyboard is on it. */
  const wanted = useRef(false);

  useGSAP(() => {
    gsap.set(badge.current, { xPercent: -50, yPercent: -50, scale: 0.85, autoAlpha: 0 });
    let shown = false;
    const update = () => {
      if (!area.current || !badge.current || (!wanted.current && !shown)) return;
      // The film stays still while sections slide over it, so the badge leaves before one reaches it.
      const reel = area.current.getBoundingClientRect();
      const middle = badge.current.offsetTop;
      const reach = badge.current.offsetHeight / 2 + 12;
      const show = wanted.current && reel.top < middle - reach && reel.bottom > middle + reach;
      if (show === shown) return;
      shown = show;
      const still = window.matchMedia(MOTION_REDUCED).matches;
      gsap.to(badge.current, { scale: show ? 1 : 0.85, autoAlpha: show ? 1 : 0, duration: still ? 0 : show ? 0.45 : 0.2, ease: "power3.out", overwrite: "auto" });
    };
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  });

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label="Play the showreel"
      aria-haspopup="dialog"
      onPointerEnter={({ pointerType }) => {
        wanted.current = pointerType === "mouse";
      }}
      onPointerLeave={() => {
        wanted.current = false;
      }}
      onFocus={({ currentTarget }) => {
        if (currentTarget.matches(":focus-visible")) wanted.current = true;
      }}
      onBlur={() => {
        wanted.current = false;
      }}
      onClick={() => {
        wanted.current = false;
        onPlay();
      }}
      className="absolute inset-0 cursor-pointer outline-none"
    >
      <span ref={area} className="absolute inset-0" />
      {/* Placed at the centre of the film, which sits a little left of the centre of the screen. */}
      <span ref={badge} className={`pointer-events-none invisible fixed top-[49.25lvh] left-1/2 z-[60] grid size-28 sm:left-[48.5%] ${glass}`}>
        <span className="flex items-center gap-1.5 text-lg font-semibold tracking-[-0.04em]">
          <Triangle className="size-4" />
          Play
        </span>
      </span>
      {/* Touch screens have no hover, so they get a badge that stays, below the film on phones. */}
      <span className={`absolute bottom-[calc(20%-4.75rem)] left-1/2 z-20 hidden size-14 -translate-x-1/2 sm:bottom-[11%] pointer-coarse:grid ${glass}`}>
        <Triangle className="size-5" />
      </span>
    </button>
  );
}
