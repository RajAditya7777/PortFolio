"use client";

import { useLenis } from "lenis/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useRef } from "react";
import { history } from "@/config/history";
import { gsap, MOTION_REDUCED, ScrollTrigger } from "@/lib/gsap";

type Turn = (path: string, hash: string) => void;

const TurnContext = createContext<Turn | null>(null);

/** Projects open on top of a page and change the address, so many addresses share one page. */
const pageOf = (pathname: string) => (pathname.startsWith(history.path) ? history.path : "/");

export const useCurrentPage = () => pageOf(usePathname());

/** Changes pages behind a sheet that slides up, in the colour of the page that comes next. */
export function PageTurnProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const page = useCurrentPage();
  const lenis = useLenis();
  const sheet = useRef<HTMLDivElement>(null);
  const pending = useRef<{ path: string; hash: string } | null>(null);

  const turn = useCallback<Turn>((path, hash) => {
    if (pending.current || !sheet.current) return;
    pending.current = { path, hash };
    lenis?.stop();
    const go = () => router.push(path, { scroll: false });
    if (window.matchMedia(MOTION_REDUCED).matches) {
      go();
      return;
    }
    gsap
      .timeline({ onComplete: go })
      .set(sheet.current, { autoAlpha: 1, y: 0, backgroundColor: path === "/" ? "var(--color-ink)" : "var(--color-bone)" })
      .fromTo(
        sheet.current,
        { clipPath: "polygon(0% 100%, 100% 125%, 100% 125%, 0% 125%)" },
        { clipPath: "polygon(0% 0%, 100% 0%, 100% 125%, 0% 125%)", duration: 0.75, ease: "expo.inOut" },
      );
  }, [lenis, router]);

  useEffect(() => {
    const arrival = pending.current;
    // Two frames, so the new page has its full height before anything measures it.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        if (!arrival) return;
        pending.current = null;
        lenis?.resize();
        lenis?.start();
        // Back was pressed while the sheet was still rising.
        if (arrival.path !== page) {
          gsap.set(sheet.current, { autoAlpha: 0 });
          return;
        }
        lenis?.scrollTo(arrival.hash || 0, { immediate: true, force: true });
        // The build history starts in the sheet's own colour, so there is nothing to uncover.
        if (page === "/") gsap.to(sheet.current, { clipPath: "polygon(0% 0%, 100% 0%, 100% 0%, 0% -25%)", duration: 0.8, ease: "expo.inOut", delay: 0.1 });
        gsap.set(sheet.current, { autoAlpha: 0, delay: page === "/" ? 0.9 : 0 });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [page, lenis]);

  return (
    <TurnContext value={turn}>
      {children}
      <div ref={sheet} aria-hidden className="invisible fixed inset-0 z-[45]" />
    </TurnContext>
  );
}

type SiteLinkProps = Omit<React.ComponentProps<"a">, "href"> & { href: string };

/** A link inside the site. Within a page it scrolls there smoothly; to another page it turns the page. */
export function SiteLink({ href, onClick, ...props }: SiteLinkProps) {
  const page = useCurrentPage();
  const turn = use(TurnContext);
  const [path, anchor] = href.split("#");
  const hash = anchor ? `#${anchor}` : "";

  // Lenis scrolls to these itself.
  if (!path || path === page) return <a {...props} href={hash || "#top"} onClick={onClick} />;

  return (
    <Link
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.metaKey || event.ctrlKey || event.shiftKey || !turn) return;
        event.preventDefault();
        turn(path, hash);
      }}
    />
  );
}
