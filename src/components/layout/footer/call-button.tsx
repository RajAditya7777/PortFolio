"use client";

import { useRef, useState } from "react";
import { site } from "@/config/site";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { CallDialog } from "./call-dialog";

/** How far the button follows the pointer, as a share of the pointer's distance from its centre. */
const PULL = 0.32;

/** The one highlighted action: opens the calendar on this page. It leans towards the pointer while hovered. */
export function CallButton(props: React.ComponentProps<"a">) {
  const button = useRef<HTMLAnchorElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [booking, setBooking] = useState(false);

  useGSAP(() => {
    gsap.matchMedia().add(`${MOTION_OK} and (pointer: fine)`, () => {
      const element = button.current;
      if (!element) return;
      const label = element.querySelector("[data-label]");
      const tweens = [element, label].map((target) => ({
        x: gsap.quickTo(target, "x", { duration: 0.9, ease: "elastic.out(1, 0.45)" }),
        y: gsap.quickTo(target, "y", { duration: 0.9, ease: "elastic.out(1, 0.45)" }),
      }));
      const pull = (x: number, y: number) =>
        tweens.forEach((tween, index) => {
          const share = index ? PULL * 0.4 : PULL;
          tween.x(x * share);
          tween.y(y * share);
        });
      const onMove = (event: PointerEvent) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const x = Number(gsap.getProperty(element, "x"));
        const y = Number(gsap.getProperty(element, "y"));
        pull(event.clientX - (left - x + width / 2), event.clientY - (top - y + height / 2));
      };
      const onLeave = () => pull(0, 0);
      element.addEventListener("pointermove", onMove);
      element.addEventListener("pointerleave", onLeave);
      return () => {
        element.removeEventListener("pointermove", onMove);
        element.removeEventListener("pointerleave", onLeave);
      };
    });
  });

  return (
    <>
      <a
        {...props}
        ref={button}
        href={site.callUrl}
        target="_blank"
        rel="noreferrer"
        aria-haspopup="dialog"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          dialog.current?.showModal();
          setBooking(true);
        }}
        className="group block w-fit rounded-full bg-vermilion text-ink focus-visible:outline-bone"
      >
        <span data-label className="flex h-15 items-center gap-3.5 pr-2 pl-7 text-xl font-semibold tracking-[-0.05em] whitespace-nowrap sm:h-[4.5rem] sm:gap-5 sm:pr-2.5 sm:pl-9 sm:text-2xl">
          Book a call
          <span className="grid size-11 place-items-center overflow-hidden rounded-full bg-ink text-vermilion sm:size-13">
            <svg viewBox="0 0 24 24" className="size-5 overflow-visible sm:size-6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {/* One arrow leaves through the corner while its twin follows it in. */}
              <g className="transition-transform duration-500 ease-out-expo group-hover:translate-x-[36px] group-hover:-translate-y-[36px]">
                <path d="M6 18 18 6M8 6h10v10" />
                <path d="M-30 54-18 42M-28 42h10v10" />
              </g>
            </svg>
          </span>
        </span>
      </a>
      <CallDialog dialogRef={dialog} active={booking} onClosed={() => setBooking(false)} />
    </>
  );
}
