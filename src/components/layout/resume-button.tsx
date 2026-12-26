"use client";

import Image from "next/image";
import { useLenis } from "lenis/react";
import { useEffect, useRef, useState } from "react";
import { resume } from "@/config/resume";
import { site } from "@/config/site";
import { setCovered } from "@/lib/cover";
import { gsap, MOTION_REDUCED } from "@/lib/gsap";

const { page } = resume;
const EDGE = 20;
/** Room the buttons need: beside the page on wide screens, above it on narrow ones. */
const BUTTONS = { width: 230, height: 76 };

/** The largest box with the page's own proportions that leaves the buttons clear. */
function fitPage() {
  const { innerWidth, innerHeight } = window;
  const fit = (top: number) => {
    const scale = Math.min((innerWidth - EDGE * 2) / page.width, (innerHeight - top - EDGE) / page.height);
    const width = page.width * scale;
    const height = page.height * scale;
    return { left: (innerWidth - width) / 2, top: top + (innerHeight - top - EDGE - height) / 2, width, height, borderRadius: 6 };
  };
  const full = fit(EDGE);
  return full.left >= BUTTONS.width ? full : fit(BUTTONS.height);
}

function getPill(element: HTMLElement | null) {
  const { left, top, width, height } = element?.getBoundingClientRect() ?? new DOMRect();
  return { left, top, width, height, borderRadius: height / 2 };
}

/** A header button that grows into the full resume, then folds back into the button. */
export function ResumeButton({ className }: { className: string }) {
  const lenis = useLenis();
  const button = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const motion = useRef<gsap.core.Timeline>(null);
  /** The picture only loads once someone is about to open it. */
  const [wanted, setWanted] = useState(false);

  const select = (query: string) => dialog.current?.querySelectorAll(query) ?? [];

  const open = () => {
    if (!dialog.current || dialog.current.open) return;
    setWanted(true);
    lenis?.stop();
    setCovered(true);
    dialog.current.showModal();
    motion.current?.kill();

    const timeline = gsap.timeline();
    motion.current = timeline;
    if (window.matchMedia(MOTION_REDUCED).matches) {
      gsap.set(sheet.current, { ...fitPage(), autoAlpha: 1 });
      gsap.set(select("[data-label]"), { autoAlpha: 0 });
      gsap.set(select("[data-page]"), { width: fitPage().width, scale: 1, opacity: 1 });
      gsap.set(select("[data-control]"), { y: 0, autoAlpha: 1 });
      timeline.fromTo(dialog.current, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      gsap.set(select("[data-blur]"), { opacity: 1 });
      return;
    }
    const pill = getPill(button.current);
    const full = fitPage();
    timeline
      .set(button.current, { opacity: 0 })
      .set(sheet.current, { ...pill, autoAlpha: 1 })
      .set(select("[data-label]"), { autoAlpha: 1 })
      // The page is drawn once at full size and only scaled, which keeps the motion smooth.
      .set(select("[data-page]"), { width: full.width, scale: pill.width / full.width, opacity: 0 })
      .fromTo(select("[data-blur]"), { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "power2.out" }, 0)
      .to(select("[data-label]"), { autoAlpha: 0, duration: 0.18 }, 0.06)
      .to(sheet.current, { ...full, duration: 1, ease: "power3.inOut" }, 0)
      .to(select("[data-page]"), { scale: 1, duration: 1, ease: "power3.inOut" }, 0)
      .to(select("[data-page]"), { opacity: 1, duration: 0.35, ease: "power1.out" }, 0.2)
      .fromTo(select("[data-control]"), { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.07, ease: "back.out(1.8)" }, 0.7);
  };

  const finish = () => {
    motion.current?.kill();
    gsap.set(button.current, { opacity: 1 });
    gsap.set(dialog.current, { clearProps: "opacity" });
    lenis?.start();
    setCovered(false);
  };

  const close = () => {
    const shut = () => dialog.current?.close();
    motion.current?.kill();
    const timeline = gsap.timeline({ onComplete: shut });
    motion.current = timeline;
    const pill = getPill(button.current);
    if (window.matchMedia(MOTION_REDUCED).matches) {
      timeline.to(dialog.current, { opacity: 0, duration: 0.15 });
      return;
    }
    timeline
      .to(select("[data-control]"), { y: -24, autoAlpha: 0, duration: 0.22, ease: "power2.in" }, 0)
      .to(sheet.current, { ...pill, duration: 0.85, ease: "power3.inOut" }, 0)
      .to(select("[data-page]"), { scale: pill.width / fitPage().width, duration: 0.85, ease: "power3.inOut" }, 0)
      .to(select("[data-page]"), { opacity: 0, duration: 0.28, ease: "power1.in" }, 0.36)
      .to(select("[data-blur]"), { opacity: 0, duration: 0.55, ease: "power2.inOut" }, 0.2)
      .to(select("[data-label]"), { autoAlpha: 1, duration: 0.18 }, 0.6)
      .to(button.current, { opacity: 1, duration: 0.2 }, 0.76)
      .to(sheet.current, { autoAlpha: 0, duration: 0.2 }, 0.78);
  };

  useEffect(() => {
    const onResize = () => {
      if (!dialog.current?.open || !motion.current) return;
      // Jump to the end of whatever was playing, then fit the new screen.
      motion.current.progress(1);
      if (!dialog.current.open) return;
      gsap.set(sheet.current, fitPage());
      gsap.set(select("[data-page]"), { width: fitPage().width });
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      motion.current?.kill();
    };
  }, []);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        onPointerEnter={() => setWanted(true)}
        onFocus={() => setWanted(true)}
        onClick={open}
        className={`cursor-pointer ${className}`}
      >
        Resume
      </button>
      <dialog
        ref={dialog}
        aria-label={`${site.firstName} ${site.lastName}'s resume`}
        data-lenis-prevent
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClose={finish}
        className="fixed inset-0 size-full max-h-none max-w-none overflow-hidden bg-transparent backdrop:bg-transparent"
      >
        <div data-blur onClick={close} className="absolute inset-0 bg-ink/45 opacity-0 backdrop-blur-2xl" />

        <div ref={sheet} className="invisible absolute overflow-hidden bg-white shadow-[0_2rem_6rem_rgb(0_0_0/0.35)]">
          <div data-page className="absolute top-0 left-0 origin-top-left will-change-transform" style={{ aspectRatio: `${page.width} / ${page.height}` }}>
            {wanted && (
              <Image src={resume.image} alt={`Resume of ${site.firstName} ${site.lastName}. Download the PDF for a text version.`} fill unoptimized loading="eager" draggable={false} />
            )}
            {resume.links.map(({ label, href, area: [left, bottom, width, height] }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="absolute rounded-xs text-vermilion hover:bg-vermilion/20"
                style={{
                  left: `${(left / page.width) * 100}%`,
                  top: `${(1 - (bottom + height + 1) / page.height) * 100}%`,
                  width: `${(width / page.width) * 100}%`,
                  height: `${((height + 3) / page.height) * 100}%`,
                }}
              />
            ))}
          </div>
          <span data-label aria-hidden className="absolute inset-0 grid place-items-center text-xs font-semibold tracking-[-0.04em] text-ink uppercase sm:text-sm">
            Resume
          </span>
        </div>

        <div className="absolute top-4 right-5 flex gap-2 text-ink sm:right-[clamp(1.25rem,3.5vw,3.5rem)] lg:top-10">
          <a
            data-control
            href={resume.pdf}
            download={resume.fileName}
            className="invisible flex h-11 items-center gap-2 rounded-full bg-vermilion pr-5 pl-4 text-sm font-semibold tracking-[-0.03em] transition-colors duration-200 hover:bg-bone focus-visible:outline-bone"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 4v11M7 10.500l5 5 5-5M5 20h14" />
            </svg>
            Download
          </a>
          <button
            data-control
            type="button"
            aria-label="Close resume"
            onClick={close}
            className="invisible grid size-11 cursor-pointer place-items-center rounded-full bg-bone transition-colors duration-200 hover:bg-vermilion focus-visible:outline-bone"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </dialog>
    </>
  );
}
