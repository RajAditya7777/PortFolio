"use client";

import { useLenis } from "lenis/react";
import { useEffect, useRef, useState } from "react";
import { ProjectPage } from "@/components/project/project-page";
import { markOpen, showSwapped, slideToNext, useSheetScroll } from "@/components/project/sheet";
import { useProjectRoute } from "@/components/project/use-project-route";
import { useIntro } from "@/components/providers/intro-provider";
import { Script } from "@/components/script";
import { history } from "@/config/history";
import type { Project } from "@/config/projects";
import { gsap, MOTION_OK, MOTION_REDUCED, useGSAP } from "@/lib/gsap";
import { write } from "@/lib/handwriting";
import { Entry } from "./entry";
import { createCurve, type Stop } from "./learning-curve";
import { HISTORY, HISTORY_WIDTH } from "./script";

/** How far down the screen the line is drawn. */
const PEN_AT = 0.64;

const BASE = `${history.path}/`;
const ROUTE = { path: history.path, base: BASE, title: history.title };

/** Every project on one line, first to latest. Any picture grows into that project's page. */
export function BuildHistory({ projects }: { projects: Project[] }) {
  const page = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drawn = useRef<HTMLDivElement>(null);
  const pen = useRef<HTMLSpanElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const motion = useRef<gsap.core.Timeline | null>(null);
  const openIndex = useRef(-1);
  /** Shared links arrive without a click, so their project opens without the picture growing. */
  const openedByClick = useRef(false);

  const { revealed, markSceneReady } = useIntro();
  const lenis = useLenis();
  const route = useProjectRoute(projects, ROUTE);
  const [curve, setCurve] = useState<{ path: string; at: (y: number) => number; height: number } | null>(null);
  const [shown, setShown] = useState(Math.max(route.index, 0));
  if (route.index >= 0 && route.index !== shown) setShown(route.index);
  const next = (shown + 1) % projects.length;

  // Nothing heavy to wait for here, so the preloader may open straight away.
  useEffect(markSceneReady, [markSceneReady]);

  useEffect(() => {
    const root = track.current;
    if (!root) return;
    const measure = () => {
      const frame = root.getBoundingClientRect();
      if (!frame.height) return;
      const stops = gsap.utils.toArray<HTMLElement>(root.querySelectorAll("[data-band]")).map((band): Stop => {
        const { left, width, top, bottom } = band.getBoundingClientRect();
        return { x: left - frame.left + width / 2, top: top - frame.top, bottom: bottom - frame.top, band: width };
      });
      const end = root.querySelector("[data-end]")?.getBoundingClientRect();
      if (end) stops.push({ x: end.left - frame.left + end.width / 2, top: frame.height, bottom: frame.height, band: 0 });
      setCurve({ ...createCurve(stops, frame.height), height: frame.height });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  // The line follows the scroll, a little behind it.
  useEffect(() => {
    if (!curve || !revealed) return;
    const still = window.matchMedia(MOTION_REDUCED).matches;
    let y = 0;
    let painted = -1;
    const update = (_time: number, delta: number) => {
      if (!track.current || !drawn.current || !pen.current) return;
      const target = window.innerHeight * PEN_AT - track.current.getBoundingClientRect().top;
      y += (gsap.utils.clamp(0, curve.height, still ? curve.height : target) - y) * (still ? 1 : 1 - Math.exp(-delta * 0.008));
      if (Math.abs(y - painted) < 0.1) return;
      painted = y;
      drawn.current.style.clipPath = `inset(0 0 ${(curve.height - y).toFixed(1)}px 0)`;
      pen.current.style.opacity = "1";
      pen.current.style.transform = `translate(${curve.at(y).toFixed(1)}px, ${y.toFixed(1)}px)`;
    };
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, [curve, revealed]);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.set("[data-head]", { yPercent: 115, rotate: 7 });
        gsap.set("[data-intro-line]", { autoAlpha: 0, y: 24 });
        gsap.set("[data-pen]", { autoAlpha: 0 });
        if (!revealed) return;

        const entrance = gsap.timeline({ delay: 0.1 });
        entrance
          .to("[data-head]", { yPercent: 0, rotate: 0, duration: 1.2, ease: "expo.out" }, 0)
          .to("[data-intro-line]", { autoAlpha: 1, y: 0, duration: 1, ease: "expo.out" }, 0.5);
        write(entrance, gsap.utils.toArray<SVGPathElement>("[data-pen]"), HISTORY, 0.35, 1.5);

        gsap.utils.toArray<HTMLElement>("[data-entry]").forEach((entry) => {
          const select = gsap.utils.selector(entry);
          gsap
            .timeline({ scrollTrigger: { trigger: entry, start: "top 78%" } })
            .fromTo(select("[data-thumb]"), { clipPath: "inset(100% 0% 0% 0% round 10px)" }, { clipPath: "inset(0% 0% 0% 0% round 10px)", duration: 1.3, ease: "expo.inOut", clearProps: "clipPath" }, 0)
            .fromTo(select("[data-picture]"), { scale: 1.3 }, { scale: 1, duration: 1.7, ease: "expo.out" }, 0.25)
            .fromTo(select("[data-line]"), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08, ease: "expo.out" }, 0.45);
        });
      });
    },
    { scope: page, dependencies: [revealed], revertOnUpdate: true },
  );

  const parts = () => {
    const element = dialog.current;
    const thumb = page.current?.querySelectorAll<HTMLElement>("[data-thumb]")[openIndex.current];
    const sheet = element?.querySelector<HTMLElement>("[data-sheet]");
    const slot = element?.querySelector<HTMLElement>("[data-slot]");
    return element && thumb && sheet && slot ? { element, thumb, sheet, slot } : null;
  };

  /** The sheet cropped to the picture on the page, with the cover exactly on top of it. */
  const folded = ({ thumb, sheet, slot }: NonNullable<ReturnType<typeof parts>>) => {
    const from = thumb.getBoundingClientRect();
    const paper = sheet.getBoundingClientRect();
    gsap.set(slot, { x: 0, y: 0, scale: 1 });
    const to = slot.getBoundingClientRect();
    return {
      crop: `inset(${from.top - paper.top}px ${paper.right - from.right}px ${paper.bottom - from.bottom}px ${from.left - paper.left}px round 10px)`,
      cover: { x: from.left - to.left, y: from.top - to.top, scale: from.width / to.width, transformOrigin: "0 0" },
    };
  };
  const FLAT = "inset(0px 0px 0px 0px round 16px)";

  /** Brings a project's row into view, for shared links and after moving on to the next project. */
  const goTo = (index: number) => {
    const entry = page.current?.querySelectorAll<HTMLElement>("[data-entry]")[index];
    if (!entry || !lenis) return;
    const { top, height } = entry.getBoundingClientRect();
    lenis.start();
    lenis.resize();
    lenis.scrollTo(window.scrollY + top - (window.innerHeight - height) / 2, { immediate: true, force: true });
  };

  const openPage = (index: number, instant: boolean) => {
    openIndex.current = index;
    if (instant) goTo(index);
    const found = parts();
    if (!found || !lenis) return;
    const { element, thumb, sheet, slot } = found;
    motion.current?.kill();
    lenis.stop();
    markOpen(true);
    if (!element.open) element.showModal();
    element.querySelector("[data-scroller]")?.scrollTo(0, 0);
    const details = element.querySelectorAll("[data-detail]");
    const rest = element.querySelectorAll("[data-more], [data-next]");
    const fold = folded(found);
    const timeline = (motion.current = gsap.timeline());
    timeline
      .set(thumb, { autoAlpha: 0 }, 0)
      .fromTo(shade.current, { autoAlpha: 0 }, { autoAlpha: 0.92, duration: 0.8, ease: "power2.inOut" }, 0)
      .fromTo(sheet, { clipPath: fold.crop }, { clipPath: FLAT, duration: 1.05, ease: "expo.inOut" }, 0)
      .fromTo(slot, fold.cover, { x: 0, y: 0, scale: 1, duration: 1.05, ease: "expo.inOut", clearProps: "transform" }, 0)
      .fromTo(details, { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out" }, 0.6)
      .fromTo(rest, { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 1, ease: "expo.out" }, 0.8);
    if (instant || window.matchMedia(MOTION_REDUCED).matches) timeline.progress(1);
  };

  const closePage = () => {
    const found = parts();
    if (openIndex.current < 0) return;
    const finish = () => {
      dialog.current?.close();
      if (found) gsap.set(found.thumb, { clearProps: "opacity,visibility" });
      gsap.set(shade.current, { autoAlpha: 0 });
      openIndex.current = -1;
      markOpen(false);
      lenis?.start();
    };
    motion.current?.kill();
    // The browser may have closed the dialog already, leaving nothing to animate.
    if (!found?.element.open || window.matchMedia(MOTION_REDUCED).matches) {
      finish();
      return;
    }
    const { element, sheet, slot } = found;
    // Scrolled down, the cover is far above the sheet; it comes back into place first.
    element.querySelector("[data-scroller]")?.scrollTo(0, 0);
    const fold = folded(found);
    motion.current = gsap
      .timeline({ onComplete: finish })
      .to(element.querySelectorAll("[data-detail], [data-more], [data-next]"), { autoAlpha: 0, duration: 0.2 }, 0)
      .to(shade.current, { autoAlpha: 0, duration: 0.8, ease: "power2.inOut" }, 0.1)
      .fromTo(sheet, { clipPath: FLAT }, { clipPath: fold.crop, duration: 0.95, ease: "expo.inOut" }, 0.05)
      .to(slot, { ...fold.cover, duration: 0.95, ease: "expo.inOut" }, 0.05)
      .set(slot, { clearProps: "transform" });
  };

  useEffect(() => {
    if (!revealed || !lenis) return;
    if (route.index < 0) {
      closePage();
      return;
    }
    const before = openIndex.current;
    if (before === route.index) return;
    if (before < 0 || !dialog.current?.open) {
      openPage(route.index, !openedByClick.current);
      return;
    }
    const thumbs = page.current?.querySelectorAll("[data-thumb]") ?? [];
    gsap.set(thumbs[before], { clearProps: "opacity,visibility" });
    gsap.set(thumbs[route.index], { autoAlpha: 0 });
    openIndex.current = route.index;
    goTo(route.index);
    lenis.stop();
    motion.current = showSwapped(dialog.current);
    // Runs only when the address changes; the helpers read live values.
  }, [route.index, revealed, lenis]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (index: number) => {
    openedByClick.current = true;
    route.open(index);
  };

  useSheetScroll(dialog, route.index >= 0 && revealed);

  // Leaving the page while a project is open.
  useEffect(() => {
    const element = dialog.current;
    return () => {
      motion.current?.kill();
      element?.close();
      openIndex.current = -1;
      markOpen(false);
    };
  }, []);

  return (
    <main ref={page} className="relative overflow-x-clip bg-bone">
      <header className="flex min-h-[78svh] flex-col justify-end px-[7.6vw] pt-36 pb-[12vw] sm:min-h-[86svh] sm:pb-[4vw]">
        <h1 className="text-[length:min(26vw,34svh)] leading-[0.86] font-semibold tracking-[-0.062em] sm:text-[length:min(16.5vw,34svh)]">
          <span className="sr-only">Build history</span>
          <span aria-hidden className="block sm:flex sm:items-baseline">
            <span className="block overflow-hidden pr-[0.06em] pb-[0.06em]">
              <span data-head className="block w-fit origin-bottom-left">
                Build
              </span>
            </span>
            <Script strokes={HISTORY} width={HISTORY_WIDTH} className="mt-[0.02em] h-[0.76em] sm:mt-0 sm:-ml-[0.02em]" />
          </span>
        </h1>
        <p
          data-intro-line
          className="mt-[11vw] max-w-[19ch] text-[1.7rem] leading-[1.05] font-semibold tracking-[-0.05em] text-balance sm:mt-[6vw] sm:text-[length:max(1.8rem,2.9vw)]"
        >
          {history.intro}
        </p>
      </header>

      <div ref={track} className="relative">
        {curve && (
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {["text-ink/12", "text-vermilion"].map((color, layer) => (
              <div key={color} ref={layer ? drawn : undefined} className="absolute inset-0" style={layer ? { clipPath: "inset(0 0 100% 0)" } : undefined}>
                <svg className={`size-full overflow-visible ${color}`} fill="none" stroke="currentColor" strokeWidth={layer ? 4 : 2} strokeLinejoin="round" strokeLinecap="round">
                  <path d={curve.path} />
                </svg>
              </div>
            ))}
            <span ref={pen} className="absolute top-0 left-0 block opacity-0">
              <span className="absolute -top-2 -left-2 block size-4 rounded-full bg-vermilion" />
              <span className="absolute -top-2 -left-2 block size-4 animate-ping rounded-full bg-vermilion/60 motion-reduce:hidden" />
            </span>
          </div>
        )}
        <ol className="relative flex flex-col gap-[20vw] px-[5vw] pt-[24vw] pb-[24vw] sm:gap-[13vw] sm:px-[7.6vw] sm:pt-[9vw] sm:pb-[13vw]">
          {projects.map((project, index) => (
            <Entry
              key={project.slug}
              project={project}
              index={index}
              count={projects.length}
              href={`${BASE}${project.slug}`}
              onOpen={() => open(index)}
            />
          ))}
        </ol>
        <span data-end aria-hidden className="absolute bottom-0 left-1/2 w-0" />
      </div>
      <p className="px-[7.6vw] pt-10 pb-[26vw] text-center text-[7.6vw] leading-none font-semibold tracking-[-0.06em] sm:pb-[14vw] sm:text-[3.4vw]">{history.ending}</p>

      <div ref={shade} aria-hidden className="invisible fixed inset-0 z-[44] bg-ink" />
      <ProjectPage
        project={projects[shown]}
        index={shown}
        next={projects[next]}
        nextIndex={next}
        dialogRef={dialog}
        onClose={() => {
          if (openIndex.current >= 0 && route.index >= 0) route.close();
        }}
        onNext={() => {
          if (!dialog.current || motion.current?.isActive()) return;
          motion.current = slideToNext(dialog.current, () => route.swap(next));
        }}
      />
    </main>
  );
}
