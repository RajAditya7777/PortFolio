"use client";

import { useRef } from "react";
import type { Track } from "@/config/tracks";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { music, MUSIC_BANDS } from "@/lib/music";

const EYES = [25, 53];
const EYE_Y = 23;

/** A tape with a face: its reels are eyes, it sings on the beat, and it sleeps when paused. */
export function Cassette({ track: { shell, label } }: { track: Track }) {
  const svg = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const select = gsap.utils.selector(svg);
        const [body] = select("[data-body]");
        const [mouth] = select("[data-mouth]");
        const eyes = select("[data-eye]");
        const reels = select("[data-reel]");
        const levels = new Float32Array(MUSIC_BANDS);
        let beat = 0;
        let voice = 0;
        let turn = 0;
        let lids = 1;
        let nextBlink = 2;

        const update = (time: number, deltaMs: number) => {
          const { open, playing } = music.get();
          if (!open) return;
          music.read(levels);
          beat += (levels[0] - beat) * (levels[0] > beat ? 0.5 : 0.16);
          voice += (levels[3] - voice) * 0.3;
          if (playing) turn += deltaMs * 0.14;
          if (time > nextBlink + 0.13) nextBlink = time + 1.6 + Math.random() * 3;
          const awake = playing && time < nextBlink ? 1 : 0.1;
          lids += (awake - lids) * 0.4;

          const sway = playing ? Math.sin(time * 3.2) * 3 : 0;
          body.setAttribute("transform", `rotate(${sway.toFixed(2)} 39 48) translate(39 50) scale(${(1 + beat * 0.03).toFixed(3)} ${(1 - beat * 0.07).toFixed(3)}) translate(-39 -50)`);
          eyes.forEach((eye, index) => eye.setAttribute("transform", `translate(${EYES[index]} ${EYE_Y}) scale(1 ${lids.toFixed(3)})`));
          reels.forEach((reel) => reel.setAttribute("transform", `rotate(${turn.toFixed(1)})`));
          mouth.setAttribute("ry", (playing ? 0.9 + voice * 2.9 : 0.8).toFixed(2));
          mouth.setAttribute("rx", (playing ? 4.4 - voice * 1.1 : 2.6).toFixed(2));
        };
        gsap.ticker.add(update);
        return () => gsap.ticker.remove(update);
      });
    },
    { scope: svg },
  );

  return (
    <svg ref={svg} viewBox="0 0 78 52" className="h-10 w-auto sm:h-13 shrink-0 overflow-visible" aria-hidden>
      <g data-body>
        <rect x="1" y="2" width="76" height="48" rx="7" fill={shell} />
        <rect x="7" y="7" width="64" height="30" rx="4" fill={label} />
        <rect x="12" y="13" width="54" height="20" rx="10" fill="#0e0e0c" />
        {EYES.map((x) => (
          <g key={x} data-eye transform={`translate(${x} ${EYE_Y})`}>
            <circle r="7.6" fill="#fff" />
            <g data-reel>
              <circle r="4.6" fill="#0e0e0c" />
              <path d="M0-4.600V-2M3.980 2.300 1.730 1M-3.980 2.300-1.730 1" stroke="#fff" strokeWidth="1.7" />
            </g>
          </g>
        ))}
        <path d="M20 50 23 40.500h32L58 50z" fill="#0e0e0c" opacity=".22" />
        <ellipse data-mouth cx="39" cy="44.800" rx="4" ry="1.400" fill="#0e0e0c" />
      </g>
    </svg>
  );
}
