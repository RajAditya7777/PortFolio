"use client";

import { useLenis } from "lenis/react";
import { useEffect, useRef, useState, type Ref } from "react";
import { site } from "@/config/site";
import { showCalendar } from "@/lib/cal";
import { colors } from "@/lib/colors";
import { setCovered } from "@/lib/cover";
import { gsap, MOTION_REDUCED } from "@/lib/gsap";

const { username, minutes } = site.call;
const linkFor = (length: number) => `${username}/${length}min`;

function Calendar({ length, shown }: { length: number; shown: boolean }) {
  const holder = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    // A fresh element each time, because Cal keeps hold of the one it is given.
    const element = document.createElement("div");
    holder.current?.append(element);
    showCalendar({
      element,
      link: linkFor(length),
      brand: colors.ink,
      onReady: () => setStatus("ready"),
      onError: () => setStatus("failed"),
    });
    return () => element.remove();
  }, [length]);

  return (
    <div hidden={!shown}>
      {status !== "ready" && (
        <p role="status" className="absolute inset-0 grid place-items-center px-6 text-center text-lg font-medium tracking-[-0.03em] text-stone">
          {status === "loading" ? (
            "Opening the calendar…"
          ) : (
            <span>
              The calendar didn&rsquo;t load.{" "}
              <a href={`${site.callUrl}/${length}min`} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-4">
                Open it on Cal.com
              </a>
            </span>
          )}
        </p>
      )}
      <div ref={holder} className={`transition-opacity duration-500 ${status === "ready" ? "" : "opacity-0"}`} />
    </div>
  );
}

/** The booking calendar, on top of the page with everything behind it blurred. */
export function CallDialog({ dialogRef, active, onClosed }: { dialogRef: Ref<HTMLDialogElement>; active: boolean; onClosed: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  const [length, setLength] = useState(minutes[minutes.length - 1]);
  /** Calendars stay once loaded, so switching back is instant. */
  const [loaded, setLoaded] = useState([length]);

  useEffect(() => {
    if (!active || !root.current) return;
    lenis?.stop();
    setCovered(true);
    const select = gsap.utils.selector(root.current);
    const still = window.matchMedia(MOTION_REDUCED).matches;
    const timeline = gsap
      .timeline()
      .fromTo(select("[data-blur]"), { opacity: 0 }, { opacity: 1, duration: still ? 0 : 0.6, ease: "power2.out" }, 0)
      .fromTo(select("[data-card]"), { y: 80, scale: 0.94, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: still ? 0 : 0.9, ease: "expo.out", clearProps: "transform" }, still ? 0 : 0.08);
    return () => {
      timeline.kill();
      lenis?.start();
      setCovered(false);
    };
  }, [active, lenis]);

  const close = () => {
    if (!root.current) return;
    const select = gsap.utils.selector(root.current);
    const duration = window.matchMedia(MOTION_REDUCED).matches ? 0 : 0.35;
    const dialog = root.current.closest("dialog");
    gsap
      .timeline({ onComplete: () => dialog?.close() })
      .to(select("[data-card]"), { y: 50, scale: 0.96, autoAlpha: 0, duration, ease: "power3.in" }, 0)
      .to(select("[data-blur]"), { opacity: 0, duration, ease: "power2.in" }, 0.05);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Book a call with ${site.firstName} ${site.lastName}`}
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClose={onClosed}
      className="fixed inset-0 size-full max-h-none max-w-none overflow-hidden bg-transparent text-ink backdrop:bg-transparent"
    >
      <div ref={root} className="grid size-full place-items-center p-3 sm:p-8">
        <div data-blur onClick={close} className="absolute inset-0 bg-ink/45 opacity-0 backdrop-blur-2xl" />
        <div data-card className="invisible relative flex h-[min(46rem,100%)] w-full max-w-[66rem] flex-col overflow-hidden rounded-2xl bg-white">
          <div className="flex items-center gap-2 bg-bone p-3 sm:p-4">
            <p className="mr-auto pl-2 text-xl font-semibold tracking-[-0.05em] sm:text-2xl">Book a call</p>
            <div role="group" aria-label="Length of the call" className="flex rounded-full border-2 border-ink p-0.5">
              {minutes.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === length}
                  onClick={() => {
                    setLength(option);
                    setLoaded((all) => (all.includes(option) ? all : [...all, option]));
                  }}
                  className={`h-9 cursor-pointer rounded-full px-3 text-sm font-semibold tracking-[-0.03em] transition-colors duration-200 sm:px-4 ${option === length ? "bg-ink text-bone" : "hover:text-vermilion"}`}
                >
                  {option} min
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="Close calendar"
              onClick={close}
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-vermilion transition-colors duration-200 hover:bg-ink hover:text-bone"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain sm:py-4">
            {active && loaded.map((option) => <Calendar key={option} length={option} shown={option === length} />)}
          </div>
        </div>
      </div>
    </dialog>
  );
}
