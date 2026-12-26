"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { Script } from "@/components/script";
import { SheetEdge } from "@/components/sheet-edge";
import { site } from "@/config/site";
import type { Social } from "@/config/socials";
import { useInView } from "@/hooks/use-in-view";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { signals } from "@/lib/hand";
import { write } from "@/lib/handwriting";
import { CallButton } from "./call-button";
import { RollLink } from "./roll-link";
import { TALK, TALK_WIDTH } from "./strokes";

const GloveScene = dynamic(() => import("@/components/canvas/glove-scene"), { ssr: false });

const PHONE =
  "M20 15.400c-1.200 0-2.400-.2-3.500-.6-.4-.1-.7 0-1 .3l-1.600 2c-2.800-1.400-5.500-3.900-6.900-6.900l2-1.700c.2-.3.300-.6.200-1C8.800 6.400 8.600 5.200 8.600 4c0-.5-.4-1-1-1H4.200C3.700 3 3 3.200 3 4c0 9.300 7.700 17 17 17 .7 0 1-.6 1-1.200v-3.400c0-.6-.5-1-1-1z";
const ARROW_UP = "M12 2.500 21 11.500l-2.600 2.600-4.500-4.500V21.500h-3.800V9.600l-4.500 4.500L3 11.500z";

/** Bone text sits above the cursor's ink so it stays readable; vermilion sits below and inverts. */
const ABOVE_INK = "relative z-[36]";

/**
 * The last screen: "Let's talk" with a robot hand between the words. The hand reacts to
 * whichever link is hovered.
 */
export function SiteFooter({ socials }: { socials: Social[] }) {
  const footer = useRef<HTMLElement>(null);
  const inView = useInView(footer);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: footer.current, start: "top 48%", toggleActions: "play none none reverse" },
        });
        timeline
          .from("[data-letter]", { yPercent: 115, rotate: 9, duration: 1.2, stagger: 0.05, ease: "expo.out" }, 0)
          .from("[data-item]", { yPercent: 120, autoAlpha: 0, duration: 1, stagger: 0.05, ease: "expo.out" }, 0.35)
          .from("[data-call]", { scale: 0.6, autoAlpha: 0, duration: 1.1, ease: "elastic.out(1, 0.6)" }, 0.55);
        write(timeline, gsap.utils.toArray<SVGPathElement>("[data-pen]"), TALK, 0.3, 1.3);
      });
    },
    { scope: footer },
  );

  return (
    <footer
      ref={footer}
      id="contact"
      data-fluid="accent"
      className="px-gutter relative flex h-svh min-h-[40rem] flex-col bg-ink pb-5 text-bone"
    >
      <SheetEdge className="bg-ink" />

      <h2 className="absolute inset-x-[clamp(1.25rem,3.5vw,3.5rem)] top-[13svh] flex items-baseline justify-between text-[18.500vw] leading-none font-semibold tracking-[-0.062em] sm:top-[calc(41svh-0.5em)] sm:text-[length:min(15.500vw,34svh)]">
        <span className="sr-only">Let&rsquo;s talk</span>
        <span aria-hidden className={`${ABOVE_INK} -ml-[0.04em] flex overflow-hidden pr-[0.06em]`}>
          {[..."Let’s"].map((letter, index) => (
            <span key={index} data-letter className="block origin-bottom-left">
              {letter}
            </span>
          ))}
        </span>
        <Script strokes={TALK} width={TALK_WIDTH} className="h-[0.84em]" />
      </h2>

      <div aria-hidden className="pointer-events-none absolute inset-0 z-[35]">
        {inView && <GloveScene />}
      </div>

      <div className="mt-auto grid grid-cols-2 items-end gap-y-9 text-xl font-semibold tracking-[-0.045em] sm:grid-cols-[1fr_auto_1fr] sm:text-[length:max(1.25rem,1.7vw)]">
        <nav aria-label="Pages" className={`${ABOVE_INK} group/list order-2 sm:order-none`}>
          {site.pages.map(({ label, href }) => (
            <div key={href} data-item>
              <RollLink
                label={label}
                href={href}
                className="transition-opacity duration-300 group-hover/list:opacity-40 hover:opacity-100!"
                {...signals({ gesture: "point", icon: ARROW_UP, side: -1 })}
              />
            </div>
          ))}
        </nav>

        <div data-call className="order-1 col-span-2 justify-self-center sm:order-none sm:col-span-1 sm:mb-2">
          <CallButton {...signals({ gesture: "call", icon: PHONE })} />
        </div>

        <nav aria-label="Social links" className={`${ABOVE_INK} group/list order-3 justify-self-end sm:order-none`}>
          {socials.map(({ label, href, icon }) => (
            <div key={href} data-item>
              <RollLink
                label={label}
                href={href}
                {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
                className="ml-auto transition-opacity duration-300 group-hover/list:opacity-40 hover:opacity-100!"
                {...signals({ gesture: "point", icon, side: 1 })}
              />
            </div>
          ))}
        </nav>
      </div>

      <div className={`${ABOVE_INK} mt-6 flex items-center justify-between border-t border-bone/15 pt-4 text-xs font-medium tracking-[-0.02em] text-bone/60 sm:mt-8 sm:text-sm`}>
        <p>
          &copy; {site.firstName} {site.lastName}. All rights reserved.
        </p>
        <RollLink label="Back to top" href="#top" className="text-bone" {...signals({ gesture: "point", icon: ARROW_UP })} />
      </div>
    </footer>
  );
}
