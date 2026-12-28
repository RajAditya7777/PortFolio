"use client";

import { useLenis } from "lenis/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { setCovered } from "@/lib/cover";
import { gsap, MOTION_REDUCED } from "@/lib/gsap";
import { getReel } from "@/lib/reel";
import { openBox, type Box } from "./frame";

/** Where the film is in the page, and how much of it the neighbouring sections hide. */
export type Place = { box: Box; clip: string };

/** Remembered for the visit, so someone who muted the film once is not surprised by it later. */
let lastMuted = false;

const round = "invisible absolute grid size-11 cursor-pointer place-items-center rounded-full transition-colors duration-200 focus-visible:outline-bone";

/** The film grows out of its place in the page, carries on playing, and shrinks back on close. */
export function Player({ getPlace, onClosing, onClosed }: { getPlace: () => Place; onClosing: () => void; onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLDivElement>(null);
  const blur = useRef<HTMLDivElement>(null);
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  const motion = useRef<gsap.core.Timeline | null>(null);
  const closing = useRef(false);
  const lenis = useLenis();
  const [muted, setMuted] = useState(lastMuted);

  const fit = useCallback(() => {
    const { width, height } = getReel().size();
    return { ...openBox(width / height), clipPath: "inset(0px 0px 0px 0px round 14px)" };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element || !film.current) return;
    const reel = getReel();
    const { box, clip } = getPlace();
    // The same video the page draws, so the picture never jumps or loads twice.
    reel.element.className = "size-full object-cover";
    film.current.append(reel.element);
    element.showModal();
    reel.element.muted = lastMuted;
    reel.element.volume = 1;
    reel.watch(true);
    setCovered(true);
    closing.current = false;

    const still = window.matchMedia(MOTION_REDUCED).matches;
    motion.current = gsap
      .timeline()
      .fromTo(film.current, { ...box, clipPath: clip }, { ...fit(), duration: still ? 0 : 0.95, ease: "power3.inOut" }, 0)
      .fromTo(blur.current, { opacity: 0 }, { opacity: 1, duration: still ? 0 : 0.7, ease: "power2.out" }, 0)
      .fromTo(controls.current, { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: still ? 0 : 0.55, stagger: 0.07, ease: "back.out(1.8)" }, still ? 0 : 0.6);

    const onResize = () => {
      if (closing.current) return;
      motion.current?.progress(1);
      gsap.set(film.current, fit());
    };
    window.addEventListener("resize", onResize);
    // Never plays on, heard but unseen, from another tab.
    const onVisibility = () => void (document.hidden ? reel.element.pause() : reel.element.play().catch(() => undefined));
    document.addEventListener("visibilitychange", onVisibility);
    // Also catches a browser that only allowed the film to start without sound.
    const onVolume = () => setMuted(reel.element.muted);
    reel.element.addEventListener("volumechange", onVolume);
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      reel.element.removeEventListener("volumechange", onVolume);
      motion.current?.kill();
      element.close();
      reel.watch(false);
      setCovered(false);
    };
  }, [fit, getPlace]);

  useEffect(() => {
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    onClosing();
    motion.current?.kill();
    const { box, clip } = getPlace();
    const still = window.matchMedia(MOTION_REDUCED).matches;
    motion.current = gsap
      .timeline({ onComplete: onClosed })
      .to(controls.current, { y: -24, autoAlpha: 0, duration: still ? 0 : 0.22, ease: "power2.in" }, 0)
      .to(getReel().element, { volume: 0, duration: 0.5, ease: "none" }, 0)
      .to(film.current, { ...box, clipPath: clip, duration: still ? 0 : 0.8, ease: "power3.inOut" }, 0)
      .to(blur.current, { opacity: 0, duration: still ? 0 : 0.55, ease: "power2.inOut" }, still ? 0 : 0.2);
  };

  const toggleSound = () => {
    lastMuted = !muted;
    getReel().element.muted = lastMuted;
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Showreel"
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="fixed inset-0 size-full max-h-none max-w-none overflow-hidden bg-transparent backdrop:bg-transparent"
    >
      <div ref={blur} onClick={close} className="absolute inset-0 bg-ink/75 opacity-0 backdrop-blur-2xl" />
      <div ref={film} className="absolute overflow-hidden bg-ink" />
      <button
        ref={(element) => {
          controls.current[0] = element;
        }}
        type="button"
        aria-label="Close showreel"
        onClick={close}
        className={`${round} top-4 right-4 bg-vermilion text-ink hover:bg-bone`}
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
      {/* Under the close button beside the film, or below the film on phones. */}
      <button
        ref={(element) => {
          controls.current[1] = element;
        }}
        type="button"
        aria-label={muted ? "Unmute" : "Mute"}
        onClick={toggleSound}
        className={`${round} inset-x-0 bottom-[max(1rem,calc(50%-72vw-4rem))] mx-auto bg-bone text-ink hover:bg-vermilion sm:left-auto sm:right-4 sm:bottom-4 sm:mx-0`}
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
          {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6" />}
        </svg>
      </button>
    </dialog>
  );
}
