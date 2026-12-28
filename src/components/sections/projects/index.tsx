"use client";

import { useLenis } from "lenis/react";
import { useEffect, useRef, useState } from "react";
import { SiteLink } from "@/components/layout/page-turn";
import { ProjectPage } from "@/components/project/project-page";
import { markOpen, showSwapped, slideToNext, useSheetScroll } from "@/components/project/sheet";
import { useProjectRoute } from "@/components/project/use-project-route";
import { useIntro } from "@/components/providers/intro-provider";
import { SheetEdge } from "@/components/sheet-edge";
import { history } from "@/config/history";
import type { Project } from "@/config/projects";
import { site } from "@/config/site";
import { useInView } from "@/hooks/use-in-view";
import { createGallery, type Box, type Gallery } from "@/lib/gallery";
import { gsap, MOTION_REDUCED, useGSAP } from "@/lib/gsap";
import { write } from "@/lib/handwriting";
import { scrollState } from "@/lib/scroll-state";
import { STROKES, WorkHeading } from "./heading";

/** All in screen heights, counted from when the section fills the screen. */
const DASHES_FROM = -0.2;
const DASHES_TO = 0.34;
const OPENS_AT = 0.4;
const CLOSES_AT = 0.28;
const ROW_FROM = 0.6;
const PER_PROJECT = 0.5;
const REST = 0.2;

const DRAG_THRESHOLD = 6;

const reduced = () => window.matchMedia(MOTION_REDUCED).matches;
const ROUTE = { path: "/", base: "/projects/", title: site.title };
const toBox = ({ left, top, width, height }: DOMRect): Box => ({ left, top, width, height });

/**
 * A dark sheet slides over the page. Three dashes draw with the scroll, open into a bending row
 * of projects, and the scroll then moves that row sideways. Any panel opens into its own page.
 */
export function Projects({ projects }: { projects: Project[] }) {
  const section = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const gallery = useRef<Gallery | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const opening = useRef<gsap.core.Timeline | null>(null);
  const morph = useRef<gsap.core.Timeline | null>(null);
  const isPageOpen = useRef(false);

  const inView = useInView(section);
  const lenis = useLenis();
  const { revealed } = useIntro();
  const route = useProjectRoute(projects, ROUTE);
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState(0);
  // Stays on the last project while its page closes.
  const [shown, setShown] = useState(Math.max(route.index, 0));
  if (route.index >= 0 && route.index !== shown) setShown(route.index);
  const count = projects.length;
  const next = (shown + 1) % count;

  useGSAP(
    () => {
      const timeline = gsap.timeline({ paused: true });
      timeline
        .fromTo("[data-selected]", { yPercent: 70, rotate: 5, autoAlpha: 0 }, { yPercent: 0, rotate: 0, autoAlpha: 1, duration: 1.1, ease: "expo.out" }, 0.4)
        .fromTo("[data-controls]", { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: "expo.out" }, 0.75);
      write(timeline, gsap.utils.toArray<SVGPathElement>("[data-pen]"), STROKES, 0.6, 1.2);
      opening.current = timeline;
    },
    { scope: section },
  );

  // Prepared once the intro is over, so it never competes with the hero.
  useEffect(() => {
    if (!revealed || !canvas.current) return;
    const element = canvas.current;
    let created: Gallery | null = null;
    const prepare = () => {
      created = gallery.current = createGallery(element, projects);
      setReady(true);
    };
    const timer = setTimeout(prepare, 1800);
    const resize = new ResizeObserver(() => created?.resize());
    resize.observe(element);
    return () => {
      clearTimeout(timer);
      resize.disconnect();
      created?.dispose();
      gallery.current = null;
      setReady(false);
      morph.current?.kill();
      markOpen(false);
    };
  }, [revealed, projects]);

  /** Page scroll that puts a project in the middle of its run. */
  const scrollFor = (index: number) => {
    if (!section.current || !screen.current) return 0;
    const height = screen.current.clientHeight;
    const top = section.current.getBoundingClientRect().top + window.scrollY;
    return top + (ROW_FROM + (index / Math.max(count - 1, 1)) * (count - 1) * PER_PROJECT) * height;
  };

  useEffect(() => {
    const root = section.current;
    const view = screen.current;
    const scene = gallery.current;
    if (!ready || !inView || !root || !view || !scene) return;
    const { state } = scene;
    const still = reduced();
    let isOpen = state.intro > 0.5;

    const update = () => {
      const height = view.clientHeight;
      const held = -root.getBoundingClientRect().top / height;
      state.draw = gsap.utils.clamp(0, 1, (held - DASHES_FROM) / (DASHES_TO - DASHES_FROM));
      state.progress = gsap.utils.clamp(0, 1, (held - ROW_FROM) / ((count - 1) * PER_PROJECT));
      state.bend = still ? 0 : scrollState.bend;
      setCurrent(Math.round(state.progress * (count - 1)));

      if (isOpen ? held < CLOSES_AT : held > OPENS_AT) {
        isOpen = !isOpen;
        gsap.to(state, {
          intro: isOpen ? 1 : 0,
          duration: still ? 0 : isOpen ? 1.25 : 0.8,
          ease: isOpen ? "expo.inOut" : "power3.inOut",
          overwrite: "auto",
        });
        opening.current?.timeScale(isOpen ? 1 : 2.2)[isOpen ? "play" : "reverse"]();
        if (still) opening.current?.progress(isOpen ? 1 : 0);
      }
      // Panels also move under a mouse that is standing still.
      if (pointer.current) state.hover = scene.hit(pointer.current.x, pointer.current.y);
      scene.render();
    };
    gsap.ticker.add(update);
    return () => {
      gsap.ticker.remove(update);
      scene.rest();
    };
  }, [ready, inView, count]);

  // Dragging, sideways wheels and clicks on the row.
  useEffect(() => {
    const root = screen.current;
    const scene = gallery.current;
    if (!ready || !root || !scene || !lenis) return;
    let drag: { id: number; x: number; from: number; moved: boolean } | null = null;

    const perPixel = () => ((count - 1) * PER_PROJECT * root.clientHeight) / scene.layout.travel;
    const point = (event: PointerEvent) => {
      const bounds = root.getBoundingClientRect();
      return scene.hit(event.clientX - bounds.left, event.clientY - bounds.top);
    };
    const onControl = (event: Event) => event.target instanceof Element && event.target.closest("a, button");

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || onControl(event)) return;
      drag = { id: event.pointerId, x: event.clientX, from: lenis.scroll, moved: false };
    };
    const onMove = (event: PointerEvent) => {
      if (!drag) {
        const bounds = root.getBoundingClientRect();
        const over = event.pointerType === "mouse" && !onControl(event);
        pointer.current = over ? { x: event.clientX - bounds.left, y: event.clientY - bounds.top } : null;
        scene.state.hover = over ? point(event) : -1;
        root.style.cursor = scene.state.hover >= 0 ? "pointer" : "";
        return;
      }
      const distance = event.clientX - drag.x;
      if (!drag.moved && Math.abs(distance) > DRAG_THRESHOLD && scene.state.intro === 1) {
        drag.moved = true;
        root.setPointerCapture(drag.id);
        root.style.cursor = "grabbing";
      }
      if (drag.moved) lenis.scrollTo(drag.from - distance * perPixel() * 1.25, { lerp: 0.16 });
    };
    const onUp = (event: PointerEvent) => {
      const clicked = drag && !drag.moved ? point(event) : -1;
      drag = null;
      root.style.cursor = "";
      if (clicked >= 0) route.open(clicked);
    };
    const onCancel = () => {
      drag = null;
    };
    const onLeave = () => {
      pointer.current = null;
      scene.state.hover = -1;
    };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || scene.state.intro < 1) return;
      event.preventDefault();
      lenis.scrollTo(lenis.targetScroll + event.deltaX * perPixel());
    };

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onCancel);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onCancel);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("wheel", onWheel);
    };
  }, [ready, lenis, count, route.open]); // eslint-disable-line react-hooks/exhaustive-deps

  const measure = () => {
    const page = dialog.current;
    const scene = gallery.current;
    if (!page || !scene) return;
    const sheet = page.querySelector("[data-sheet]");
    const slot = page.querySelector("[data-slot]");
    if (sheet) scene.state.sheet = toBox(sheet.getBoundingClientRect());
    if (slot) scene.state.slot = toBox(slot.getBoundingClientRect());
  };

  const openPage = (index: number) => {
    const page = dialog.current;
    if (!page || !lenis) return;
    const select = gsap.utils.selector(section.current);
    const scene = gallery.current;

    // Arriving by link, or with the row out of view: go there first.
    const target = scrollFor(index);
    const away = Math.abs(window.scrollY - target) > window.innerHeight * PER_PROJECT * 1.5;
    const jump = away || !scene || scene.state.intro < 1;
    if (jump) lenis.scrollTo(target, { immediate: true, force: true });

    lenis.stop();
    markOpen(true);
    isPageOpen.current = true;
    morph.current?.kill();
    if (!page.open) page.showModal();
    page.querySelector("[data-scroller]")?.scrollTo(0, 0);
    measure();

    // The page's video goes on from where the panel's was.
    const [video, panelVideo] = [page.querySelector<HTMLVideoElement>("[data-slot] video"), scene?.videoOf(index)];
    if (video && panelVideo) video.currentTime = panelVideo.currentTime;

    const timeline = (morph.current = gsap.timeline());
    const instant = !scene || jump || reduced();
    if (scene) {
      scene.state.openIndex = index;
      scene.state.hover = -1;
      pointer.current = null;
      timeline.fromTo(scene.state, { open: scene.state.open }, { open: 1, duration: instant ? 0 : 1.05, ease: "expo.inOut" }, 0);
    }
    timeline
      .set(select("[data-paper], [data-slot], [data-more], [data-next]"), { autoAlpha: 0 }, 0)
      .set(select("[data-detail]"), { autoAlpha: 0, y: 46 }, 0)
      .to(select("[data-chrome]"), { autoAlpha: 0, duration: 0.3 }, 0)
      .to(select("[data-detail]"), { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out" }, instant ? 0 : 0.6)
      .set(select("[data-paper], [data-slot]"), { autoAlpha: 1 }, instant ? 0 : 1.05)
      .fromTo(select("[data-more], [data-next]"), { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 1, ease: "expo.out" }, instant ? 0 : 0.8);
  };

  const closePage = () => {
    const page = dialog.current;
    if (!page || !isPageOpen.current) return;
    isPageOpen.current = false;
    const select = gsap.utils.selector(section.current);
    const scene = gallery.current;
    const finish = () => {
      page.close();
      if (scene) scene.state.openIndex = -1;
      markOpen(false);
      lenis?.start();
    };

    morph.current?.kill();
    // The browser may have closed the dialog already, leaving nothing to measure.
    if (page.open) measure();
    const [video, panelVideo] = [page.querySelector<HTMLVideoElement>("[data-slot] video"), scene?.videoOf(scene.state.openIndex)];
    if (video && panelVideo) panelVideo.currentTime = video.currentTime;
    const timeline = (morph.current = gsap.timeline({ onComplete: finish }));
    if (!scene || reduced()) {
      if (scene) scene.state.open = 0;
      timeline.set(select("[data-chrome]"), { autoAlpha: 1 });
      return;
    }
    timeline
      .to(select("[data-detail], [data-more], [data-next]"), { autoAlpha: 0, duration: 0.2 }, 0)
      .set(select("[data-paper], [data-slot]"), { autoAlpha: 0 }, 0.12)
      .to(scene.state, { open: 0, duration: 0.95, ease: "expo.inOut" }, 0.08)
      .to(select("[data-chrome]"), { autoAlpha: 1, duration: 0.5 }, 0.7);
  };

  const showNext = () => {
    if (!dialog.current || morph.current?.isActive()) return;
    morph.current = slideToNext(dialog.current, () => route.swap(next));
  };

  const isOpenRoute = route.index >= 0;
  const shownIndex = useRef(-1);
  useEffect(() => {
    if (!ready || !lenis) return;
    const page = dialog.current;
    const before = shownIndex.current;
    shownIndex.current = route.index;
    if (route.index < 0) {
      closePage();
      return;
    }
    if (before < 0 || !page || !isPageOpen.current) {
      openPage(route.index);
      return;
    }
    if (before === route.index) return;
    // Another project in the same page.
    lenis.start();
    lenis.scrollTo(scrollFor(route.index), { immediate: true, force: true });
    lenis.stop();
    if (gallery.current) gallery.current.state.openIndex = route.index;
    morph.current = showSwapped(page);
    // Runs only when the address or the scene changes; the helpers read live values.
  }, [route.index, ready, lenis]); // eslint-disable-line react-hooks/exhaustive-deps

  useSheetScroll(dialog, isOpenRoute && ready);

  // The drawn sheet follows window resizes.
  useEffect(() => {
    if (!isOpenRoute || !ready) return;
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isOpenRoute, ready]);

  return (
    <section
      ref={section}
      id="work"
      aria-labelledby="work-title"
      className="relative bg-ink text-bone"
      style={{ height: `${(1 + ROW_FROM + (count - 1) * PER_PROJECT + REST) * 100}svh` }}
    >
      <SheetEdge className="bg-ink" />
      {/* Links land here, where the row is already open. */}
      <div id="projects" className="absolute" style={{ top: `${ROW_FROM * 100}svh` }} />

      <div ref={screen} className="sticky top-0 h-svh touch-pan-y overflow-hidden select-none">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />

        <div data-chrome className="pointer-events-none absolute inset-x-[7.6vw] top-[15svh] sm:inset-x-[9.8vw] sm:top-[17svh]">
          <WorkHeading />
        </div>

        {/* Phones: the project in view, in words. Wide screens print its name on the panel. */}
        <div data-chrome className="pointer-events-none absolute inset-x-[7.6vw] top-[calc(40.5svh+31vw)] sm:hidden">
          <div data-controls>
            <div key={current} className="motion-safe:animate-rise">
              <h3 className="text-[min(11vw,6svh)] leading-none font-semibold tracking-[-0.055em]">{projects[current].title}</h3>
              <p className="mt-2.5 text-base leading-snug font-medium tracking-[-0.025em] text-pretty text-bone/70">{projects[current].summary}</p>
              <button
                type="button"
                onClick={() => route.open(current)}
                className="pointer-events-auto mt-4 flex h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-bone px-4 text-sm font-semibold tracking-[-0.03em] active:bg-bone active:text-ink"
              >
                Open project
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M6 18 18 6M8 6h10v10" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div data-chrome className="absolute inset-x-[7.6vw] bottom-[4svh] sm:inset-x-[9.8vw]">
          <div data-controls className="flex items-center justify-between">
            <p aria-hidden className="hidden text-base font-semibold tracking-[-0.03em] tabular-nums sm:block sm:w-72">
              {current + 1} / {count}
            </p>
            <div className="flex">
              {projects.map(({ slug, title }, index) => (
                <button
                  key={slug}
                  type="button"
                  aria-label={`Go to ${title}`}
                  aria-current={index === current}
                  onClick={() => lenis?.scrollTo(scrollFor(index), { duration: 1.1 })}
                  className="group cursor-pointer px-1 py-4 sm:px-1.5"
                >
                  <span
                    className={`block h-[3px] rounded-full transition-all duration-500 ease-out-expo ${index === current ? "w-8 bg-vermilion sm:w-13" : "w-4 bg-bone/35 group-hover:bg-bone sm:w-6"}`}
                  />
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-1.5 sm:w-72">
              <a
                href="#contact"
                aria-label="Skip projects and go to contact"
                className="group flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold tracking-[-0.04em] uppercase transition-colors duration-200 hover:text-vermilion sm:px-4"
              >
                Skip
                <svg viewBox="0 0 24 24" className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:translate-y-1" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M12 4v16M5 13l7 7 7-7" />
                </svg>
              </a>
              <a
                href={`/projects/${projects[current].slug}`}
                aria-label={`Open ${projects[current].title}`}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  route.open(current);
                }}
                className="sr-only rounded-full border-2 border-bone text-sm font-semibold tracking-[-0.04em] whitespace-nowrap uppercase focus-visible:not-sr-only focus-visible:flex focus-visible:h-10 focus-visible:items-center focus-visible:px-4"
              >
                Open
              </a>
              <SiteLink
                href={history.path}
                aria-label="View all projects"
                className="flex h-10 items-center rounded-full bg-vermilion px-4 text-sm font-semibold tracking-[-0.04em] whitespace-nowrap text-ink uppercase transition-colors duration-200 hover:bg-bone"
              >
                View all<span className="hidden sm:inline">&nbsp;projects</span>
              </SiteLink>
            </div>
          </div>
        </div>
      </div>

      <ProjectPage
        project={projects[shown]}
        index={shown}
        next={projects[next]}
        nextIndex={next}
        dialogRef={dialog}
        onClose={() => {
          if (isPageOpen.current) route.close();
        }}
        onNext={showNext}
      />
    </section>
  );
}
