import { gsap } from "./gsap";

/** One pen stroke. `pace` is its share of the writing time. */
export type Stroke = { d: string; pace: number };

/** Adds the writing of a <Script> to a timeline, stroke by stroke. */
export function write(timeline: gsap.core.Timeline, paths: SVGPathElement[], strokes: Stroke[], start: number, duration: number) {
  const total = strokes.reduce((sum, { pace }) => sum + pace, 0);
  let at = start;
  paths.forEach((path, index) => {
    const share = (strokes[index].pace / total) * duration;
    // Hidden until its turn, because round caps show as dots on an empty line.
    timeline
      .fromTo(path, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, at)
      .fromTo(path, { drawSVG: "0%" }, { drawSVG: "100%", duration: share, ease: "sine.inOut" }, at);
    at += share;
  });
}
