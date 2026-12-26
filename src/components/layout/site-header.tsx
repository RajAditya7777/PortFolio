"use client";

import { useIntro } from "@/components/providers/intro-provider";
import { site } from "@/config/site";
import { SoundMark } from "./music/sound-mark";
import { ResumeButton } from "./resume-button";

const pill =
  "grid h-9 place-items-center rounded-full border-2 border-current px-2.5 text-xs font-semibold tracking-[-0.04em] uppercase transition-colors duration-200 hover:bg-bone hover:text-black sm:min-w-[6.8rem] sm:text-sm";

/** Sits above the preloader. Difference blending keeps it readable on every section. */
export function SiteHeader() {
  const { started } = useIntro();

  return (
    <header
      className={`px-gutter fixed inset-x-0 top-0 z-50 grid h-24 grid-cols-[1fr_auto_1fr] items-center text-bone mix-blend-difference transition-opacity duration-700 sm:h-32 in-data-project-open:pointer-events-none in-data-project-open:opacity-0! in-data-project-open:duration-200 ${started ? "opacity-100" : "opacity-0"}`}
    >
      <a href="#top" aria-label="Back to top" className="justify-self-start">
        <svg viewBox="0 0 34 28" className="h-8 w-auto" aria-hidden>
          <path
            d="M4 24 12 4 20 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="23.2" r="4" fill="currentColor" />
        </svg>
      </a>
      <SoundMark />
      <nav aria-label="Main" className="flex gap-1 justify-self-end">
        <ResumeButton className={pill} />
        {site.nav.map(({ label, href }) => (
          <a
            key={href}
            href={href}
            className={pill}
          >
            {label}
          </a>
        ))}
      </nav>
    </header>
  );
}
