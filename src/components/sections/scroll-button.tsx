/** Shows there is more below, and goes there. Sits in the corner of the hero. */
export function ScrollButton() {
  return (
    <a
      href="#showreel"
      aria-label="Scroll down"
      className="flex h-12 items-center gap-3 rounded-full bg-vermilion pr-1.5 pl-5 text-sm font-semibold tracking-[-0.04em] text-ink uppercase transition-[scale] duration-300 ease-out-expo hover:scale-106 active:scale-95 sm:h-14 sm:pl-6 sm:text-base"
    >
      Scroll
      <span className="grid size-9 place-items-center overflow-hidden rounded-full bg-ink text-vermilion sm:size-11">
        <svg viewBox="0 0 24 24" className="size-6 overflow-hidden" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <g className="motion-safe:animate-drop">
            <path d="M12 5v14M6 13l6 6 6-6" />
            <path d="M12-19v14M6-11l6 6 6-6" />
          </g>
        </svg>
      </span>
    </a>
  );
}
