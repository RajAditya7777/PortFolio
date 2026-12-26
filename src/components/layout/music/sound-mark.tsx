"use client";

import { useRef } from "react";
import { useMusic } from "@/hooks/use-music";
import { gsap, MOTION_REDUCED, useGSAP } from "@/lib/gsap";
import { music, MUSIC_BANDS } from "@/lib/music";

const WIDTH = 84;
const HEIGHT = 36;
const BAR = 4;
/** Mirrored around the middle bar, which plays the bass. */
const BARS = MUSIC_BANDS * 2 - 1;
const SPACING = (WIDTH - BAR) / (BARS - 1);

/** Eyes sit this far from the middle, and a little above it. */
const EYE = { width: 6, height: 11, x: 11.5, y: -3 };
/** How far the face can look to each side, and up or down. */
const LOOK = { x: 8, y: 2.6 };

const middle = (BARS - 1) / 2;
const centre = (index: number) => BAR / 2 + index * SPACING;
const isEye = (index: number) => Math.abs(index - middle) === 2;
/** Full height of a bar: together they fill an oval. */
const reach = (index: number) => {
  const x = (index - middle) / (middle + 0.75);
  return HEIGHT * Math.sqrt(1 - x * x);
};

/**
 * The site's symbol: a small robot face that watches the pointer and blinks. When music plays its
 * eyes stretch into sound bars; when it stops they become eyes again. Clicking it opens the
 * player, and starts the music if it is silent.
 */
export function SoundMark() {
  const button = useRef<HTMLButtonElement>(null);
  const { open, playing } = useMusic();

  useGSAP(
    () => {
      const still = window.matchMedia(MOTION_REDUCED).matches;
      const face = button.current?.querySelector("[data-face]");
      const smile = button.current?.querySelector("[data-smile]");
      const bars = gsap.utils.toArray<SVGRectElement>("[data-bar]");
      const levels = new Float32Array(MUSIC_BANDS);
      const heard = new Float32Array(BARS);
      const goal = { x: 0, y: 0 };
      const look = { x: 0, y: 0 };
      let sound = 0;
      let lids = 1;
      let nextBlink = 2;

      const draw = () => {
        const calm = 1 - sound;
        face?.setAttribute("opacity", Math.max(1 - sound * 1.8, 0).toFixed(3));
        face?.setAttribute("transform", `translate(${WIDTH / 2} ${HEIGHT / 2}) scale(${(1 + sound * 0.12).toFixed(3)} ${(1 - sound * 0.6).toFixed(3)})`);
        smile?.setAttribute("transform", `translate(${(look.x * 0.85).toFixed(2)} ${(look.y * 0.85).toFixed(2)})`);
        bars.forEach((bar, index) => {
          const eye = isEye(index) ? 1 : 0;
          const width = BAR + eye * (EYE.width - BAR) * calm;
          const height = eye * EYE.height * lids * calm + Math.max(BAR, reach(index) * heard[index]) * sound;
          const rest = WIDTH / 2 + Math.sign(index - middle) * EYE.x + look.x;
          const x = centre(index) + eye * (rest - centre(index)) * calm;
          const y = HEIGHT / 2 + eye * (EYE.y + look.y) * calm;
          bar.setAttribute("width", width.toFixed(2));
          bar.setAttribute("height", height.toFixed(2));
          bar.setAttribute("rx", (Math.min(width, height) / 2).toFixed(2));
          bar.setAttribute("x", (x - width / 2).toFixed(2));
          bar.setAttribute("y", (y - height / 2).toFixed(2));
        });
      };

      if (still) {
        const show = () => {
          sound = music.get().playing ? 1 : 0;
          heard.fill(0.8);
          draw();
        };
        show();
        return music.subscribe(show);
      }

      const onMove = ({ clientX, clientY }: PointerEvent) => {
        const bounds = button.current?.getBoundingClientRect();
        if (!bounds) return;
        const x = clientX - (bounds.left + bounds.width / 2);
        const y = clientY - (bounds.top + bounds.height / 2);
        // Direction matters more than distance, and it calms down when the pointer is close.
        const distance = Math.hypot(x, y);
        const pull = distance / (distance + 90) / Math.max(distance, 1);
        goal.x = x * pull * LOOK.x;
        goal.y = y * pull * LOOK.y;
      };
      const update = (time: number) => {
        const { playing: active } = music.get();
        music.read(levels);
        sound += ((active ? 1 : 0) - sound) * 0.13;
        heard.forEach((height, index) => {
          const target = 0.2 + 0.8 * levels[Math.abs(index - middle)];
          // Quick to rise and slower to fall, like a real meter.
          heard[index] += (target - height) * (target > height ? 0.42 : 0.14);
        });
        look.x += (goal.x - look.x) * 0.12;
        look.y += (goal.y - look.y) * 0.12;
        if (time > nextBlink + 0.12) nextBlink = time + 2 + Math.random() * 3.5;
        lids += ((time < nextBlink ? 1 : 0.12) - lids) * 0.45;
        draw();
      };
      window.addEventListener("pointermove", onMove);
      gsap.ticker.add(update);
      return () => {
        window.removeEventListener("pointermove", onMove);
        gsap.ticker.remove(update);
      };
    },
    { scope: button },
  );

  return (
    <button
      ref={button}
      type="button"
      data-sound-mark
      aria-label={playing ? "Open music player" : "Play music"}
      aria-expanded={open}
      aria-controls="music-player"
      onClick={({ detail }) => {
        music.setOpen(true);
        if (!playing) music.play();
        // Opened from the keyboard: continue inside the player.
        if (detail === 0) setTimeout(() => document.querySelector<HTMLElement>("#music-player button")?.focus(), 120);
      }}
      className={`-my-3 -ml-3 cursor-pointer rounded-full p-3 -outline-offset-2 transition-[opacity,scale] duration-300 ease-out-expo hover:scale-110 sm:-mr-3 ${open ? "opacity-0" : ""}`}
    >
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-5 w-auto overflow-visible sm:h-[2.4rem]" fill="currentColor" aria-hidden>
        <g data-face transform={`translate(${WIDTH / 2} ${HEIGHT / 2})`} fill="none" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round">
          <rect x="-29" y="-16" width="58" height="32" rx="13" />
          <path data-smile d="M-5 6.200Q0 10.200 5 6.2" strokeWidth="3.2" />
        </g>
        {Array.from({ length: BARS }, (_, index) => {
          const { width, height } = isEye(index) ? EYE : { width: 0, height: 0 };
          const x = WIDTH / 2 + Math.sign(index - middle) * EYE.x - width / 2;
          return <rect key={index} data-bar x={x} y={HEIGHT / 2 + EYE.y - height / 2} width={width} height={height} rx={width / 2} />;
        })}
      </svg>
    </button>
  );
}
