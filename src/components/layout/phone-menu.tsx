"use client";

import { useEffect, useRef, useState } from "react";
import { useIntro } from "@/components/providers/intro-provider";
import { site } from "@/config/site";
import { SiteLink, useCurrentPage } from "./page-turn";
import { ResumeButton } from "./resume-button";

const item = "flex h-14 w-full items-center px-5 text-left text-2xl font-semibold tracking-[-0.05em] active:bg-ink active:text-bone";

/** Phones only: the header links behind one button. Kept outside the header, whose blending would change its colour. */
export function PhoneMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { started } = useIntro();
  const isHome = useCurrentPage() === "/";
  const links = isHome ? site.nav : [{ label: "Home", href: "/" }, ...site.nav];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = ({ target }: PointerEvent) => {
      if (target instanceof Node && !root.current?.contains(target)) setOpen(false);
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      // The resume opens from in here, and closes first.
      if (key !== "Escape" || root.current?.querySelector("dialog[open]")) return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className={`transition-opacity duration-700 sm:hidden in-data-project-open:pointer-events-none in-data-project-open:opacity-0! ${started ? "" : "opacity-0"}`}
    >
      <div className={`fixed top-0 right-5 z-50 flex h-24 items-center text-bone ${open ? "" : "mix-blend-difference"}`}>
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="phone-menu"
          onClick={() => setOpen(!open)}
          className={`flex h-10 cursor-pointer items-center gap-2 rounded-full border-2 px-3.5 text-xs font-semibold tracking-[-0.04em] uppercase ${open ? "border-ink bg-ink" : "border-current"}`}
        >
          {open ? "Close" : "Menu"}
          <span aria-hidden className="relative block h-2 w-3.5">
            <span className={`absolute inset-x-0 top-0 h-0.5 rounded-full bg-current transition-transform duration-300 ease-out-expo ${open ? "translate-y-[3px] rotate-45" : ""}`} />
            <span className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-current transition-transform duration-300 ease-out-expo ${open ? "-translate-y-[3px] -rotate-45" : ""}`} />
          </span>
        </button>
      </div>
      <nav
        id="phone-menu"
        aria-label="Menu"
        inert={!open}
        className={`fixed top-20 right-5 z-[49] w-52 origin-top-right divide-y-2 divide-ink/15 overflow-hidden rounded-2xl bg-vermilion text-ink transition-[scale,opacity,visibility] ease-out-expo ${open ? "duration-500" : "invisible scale-75 opacity-0 duration-200"}`}
      >
        <ResumeButton className={item} />
        {links.map(({ label, href }) => (
          <SiteLink key={label} href={href} onClick={() => setOpen(false)} className={item}>
            {label}
          </SiteLink>
        ))}
      </nav>
    </div>
  );
}
