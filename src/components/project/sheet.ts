import Lenis from "lenis";
import { useEffect, type RefObject } from "react";
import { gsap, MOTION_REDUCED } from "@/lib/gsap";

/** Movements inside an open project page, shared by the home gallery and the build history. */

const select = (page: HTMLElement, query: string) => gsap.utils.toArray<HTMLElement>(page.querySelectorAll(query));

/** Lets the header step aside while a project page covers the screen. */
export const markOpen = (open: boolean) => document.documentElement.toggleAttribute("data-project-open", open);

/** The next cover slides up into the cover's place, ready for the page to change underneath it. */
export function slideToNext(page: HTMLElement, onComplete: () => void) {
  const [cover] = select(page, "[data-next]");
  const [scroller] = select(page, "[data-scroller]");
  const [sheet] = select(page, "[data-sheet]");
  const [slot] = select(page, "[data-slot]");
  const sheetTop = sheet.getBoundingClientRect().top;
  const slotTop = slot.getBoundingClientRect().top - sheetTop + scroller.scrollTop;
  const distance = cover.getBoundingClientRect().top - sheetTop - slotTop;
  const still = window.matchMedia(MOTION_REDUCED).matches;
  return gsap
    .timeline({ onComplete })
    .to(select(page, "[data-detail]:not(button), [data-more], [data-slot]"), { autoAlpha: 0, duration: 0.35 }, 0)
    .to(cover, { y: -distance, duration: still ? 0 : 0.95, ease: "expo.inOut" }, 0);
}

/** After slideToNext, once the page shows the new project: its cover is already in place. */
export function showSwapped(page: HTMLElement) {
  page.querySelector("[data-scroller]")?.scrollTo(0, 0);
  return gsap
    .timeline()
    .set(select(page, "[data-slot]"), { autoAlpha: 1 }, 0)
    .set(select(page, "[data-next]"), { y: 0 }, 0)
    .fromTo(select(page, "[data-detail]:not(button)"), { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out" }, 0.05)
    .fromTo(select(page, "[data-more]"), { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 1, ease: "expo.out" }, 0.05);
}

/** Smooth scrolling inside the page while it is open. */
export function useSheetScroll(dialog: RefObject<HTMLDialogElement | null>, active: boolean) {
  useEffect(() => {
    const wrapper = dialog.current?.querySelector<HTMLElement>("[data-scroller]");
    const content = dialog.current?.querySelector<HTMLElement>("[data-content]");
    if (!active || !wrapper || !content) return;
    const inner = new Lenis({ wrapper, content, autoRaf: false, lerp: 0.1 });
    const update = (time: number) => inner.raf(time * 1000);
    gsap.ticker.add(update);
    return () => {
      gsap.ticker.remove(update);
      inner.destroy();
    };
  }, [dialog, active]);
}
