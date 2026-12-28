"use client";

import { useEffect, useRef } from "react";
import { tracks } from "@/config/tracks";
import { useMusic } from "@/hooks/use-music";
import { gsap, MOTION_OK, MOTION_REDUCED, useGSAP } from "@/lib/gsap";
import { music } from "@/lib/music";
import { Cassette } from "./cassette";

/** How long it waits after the pointer leaves. */
const LEAVE_MS = 1600;

const round = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[scale,background-color,color] duration-200 focus-visible:outline-bone active:scale-90";

/** A notch that drops from the top edge: a singing cassette, play or pause, and change track. */
export function MusicPlayer() {
  const { open, playing, index } = useMusic();
  const notch = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const closing = useRef(0);
  /** Until it first opens there is nothing to close, so nothing may animate. */
  const opened = useRef(false);
  const track = tracks[index];

  const closeAfter = (delay: number) => {
    window.clearTimeout(closing.current);
    closing.current = window.setTimeout(() => {
      // Never close under someone using the keyboard.
      if (!notch.current?.querySelector(":focus-visible")) music.setOpen(false);
    }, delay);
  };
  const stayOpen = () => window.clearTimeout(closing.current);

  useEffect(() => {
    document.addEventListener("visibilitychange", music.onVisibility);
    return () => document.removeEventListener("visibilitychange", music.onVisibility);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = ({ target }: PointerEvent) => {
      if (target instanceof Element && !target.closest("#music-player, [data-sound-mark]")) music.setOpen(false);
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      music.setOpen(false);
      document.querySelector<HTMLElement>("[data-sound-mark]")?.focus();
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useGSAP(
    () => {
      if (!open && !opened.current) {
        gsap.set(notch.current, { scaleX: 0.24, scaleY: 0, autoAlpha: 0 });
        gsap.set("[data-part]", { y: -14, autoAlpha: 0 });
        return;
      }
      opened.current = true;
      const still = window.matchMedia(MOTION_REDUCED).matches;
      gsap.to(notch.current, {
        scaleX: open ? 1 : 0.24,
        scaleY: open ? 1 : 0,
        autoAlpha: open ? 1 : 0,
        duration: still ? 0 : open ? 0.75 : 0.35,
        ease: open ? "back.out(1.7)" : "power3.in",
        overwrite: true,
      });
      gsap.to("[data-part]", {
        y: open ? 0 : -14,
        autoAlpha: open ? 1 : 0,
        duration: still ? 0 : open ? 0.5 : 0.12,
        delay: open && !still ? 0.16 : 0,
        stagger: open ? 0.05 : 0,
        ease: "back.out(2)",
        overwrite: true,
      });
      if (!open) return;
      const update = () => {
        gsap.set(line.current, { scaleX: music.progress() });
      };
      gsap.ticker.add(update);
      return () => gsap.ticker.remove(update);
    },
    { scope: notch, dependencies: [open] },
  );

  // A new tape drops in and the title rolls over.
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo("[data-tape]", { y: -70, rotate: -24 }, { y: 0, rotate: 0, duration: 0.75, ease: "back.out(1.6)" });
        gsap.fromTo("[data-title]", { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: "expo.out" });
        // A title wider than its space glides to its end and back.
        const title = notch.current?.querySelector<HTMLElement>("[data-title]");
        const hidden = title?.parentElement ? title.offsetWidth - title.parentElement.clientWidth : 0;
        if (title && hidden > 0) {
          gsap.fromTo(title, { x: 0 }, { x: -hidden, duration: 1 + hidden / 30, delay: 1.4, ease: "sine.inOut", repeat: -1, yoyo: true, repeatDelay: 1.2 });
        }
      });
    },
    { scope: notch, dependencies: [index], revertOnUpdate: true },
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[55] flex justify-center">
      <div
        ref={notch}
        id="music-player"
        role="region"
        aria-label="Music player"
        inert={!open}
        onPointerEnter={stayOpen}
        onPointerLeave={({ pointerType }) => pointerType === "mouse" && closeAfter(LEAVE_MS)}
        onPointerDown={stayOpen}
        className="pointer-events-auto invisible relative w-[min(26rem,calc(100vw-3.5rem))] origin-top rounded-b-[1.900rem] bg-[#191816] text-bone"
      >
        {/* Curved shoulders, so it grows out of the edge of the screen. */}
        <span aria-hidden className="absolute top-0 right-full size-5 bg-[radial-gradient(circle_at_0_100%,transparent_1.220rem,#191816_1.250rem)]" />
        <span aria-hidden className="absolute top-0 left-full size-5 bg-[radial-gradient(circle_at_100%_100%,transparent_1.220rem,#191816_1.250rem)]" />

        <div className="flex h-24 items-center gap-3 overflow-hidden rounded-b-[1.900rem] pr-3 pl-4 sm:gap-3.5 sm:pr-4 sm:pl-5">
          <div data-part>
            <div data-tape>
              <Cassette track={track} />
            </div>
          </div>
          <div data-part className="min-w-0 flex-1">
            <p className="overflow-hidden text-base leading-tight sm:text-lg font-semibold tracking-[-0.045em]">
              <span data-title className="block w-max whitespace-nowrap">
                {track.title}
              </span>
            </p>
            <p className="mt-0.5 truncate text-xs font-medium tracking-[-0.01em] text-bone/60">
              {track.artist}
            </p>
            <span aria-hidden className="mt-2 block h-[3px] overflow-hidden rounded-full bg-bone/15">
              <span ref={line} className="block h-full origin-left scale-x-0 rounded-full bg-vermilion" />
            </span>
          </div>
          <button
            data-part
            type="button"
            aria-label={playing ? "Pause music" : "Play music"}
            onClick={() => (playing ? music.pause() : music.play())}
            className={`${round} bg-vermilion text-ink hover:bg-bone`}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
              {playing ? <path d="M8 5.500v13M16 5.500v13" strokeWidth="4.600" /> : <path d="M8 5.500v13l10.500-6.500z" strokeWidth="2.600" />}
            </svg>
          </button>
          <button
            data-part
            type="button"
            aria-label={`Change track. Next: ${tracks[(index + 1) % tracks.length].title}`}
            onClick={() => music.next()}
            className={`${round} -ml-1.5 bg-bone/12 hover:bg-bone hover:text-ink`}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
              <path d="M6 6.500v11l8.500-5.500z" strokeWidth="2.400" />
              <path d="M18.500 6v12" strokeWidth="3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
