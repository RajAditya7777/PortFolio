"use client";

import { useEffect, useRef, useState } from "react";
import type { Architecture } from "@/config/projects";

const NODE = 68;
const GAP = 60;
/** Room between boxes in a row, as a share of the width, and the most a box may grow to. */
const SPACE = 0.055;
const MAX_WIDTH = 210;

/** A system drawn from its description in the config. A pulse runs along each line, the way data moves. */
export function ArchitectureDiagram({ architecture: { rows, flows }, label }: { architecture: Architecture; label: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const height = rows.length * NODE + (rows.length - 1) * GAP;
  const boxes = new Map(
    rows.flatMap((row, level) => {
      const share = width / row.length;
      const boxWidth = Math.min(share - (row.length > 1 ? width * SPACE : 0), MAX_WIDTH);
      return row.map((node, position) => [node.id, { node, level, x: (position + 0.5) * share, y: level * (NODE + GAP), width: boxWidth }] as const);
    }),
  );

  const lines = flows.flatMap(({ from, to }) => {
    const [start, end] = [boxes.get(from), boxes.get(to)];
    if (!start || !end) return [];
    if (start.level === end.level) {
      const way = Math.sign(end.x - start.x);
      const y = start.y + NODE / 2;
      return [`M${start.x + (way * start.width) / 2} ${y} H${end.x - (way * end.width) / 2}`];
    }
    const down = end.level > start.level;
    const y0 = start.y + (down ? NODE : 0);
    const y1 = end.y + (down ? 0 : NODE);
    const middle = (y0 + y1) / 2;
    return [`M${start.x} ${y0} C${start.x} ${middle} ${end.x} ${middle} ${end.x} ${y1}`];
  });

  return (
    <div className="rounded-[10px] bg-ink px-4 py-8 text-bone sm:px-[2.4vw] sm:py-[3vw]">
      <div ref={frame} role="group" aria-label={label} className="relative" style={{ height }}>
        <svg aria-hidden className="absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round">
          {lines.map((d, index) => (
            <g key={index}>
              <path d={d} className="stroke-bone/30" strokeWidth="2" />
              <path
                d={d}
                pathLength={1}
                strokeDasharray="0.14 2"
                style={{ animationDelay: `${index * -0.7}s` }}
                className="animate-flow stroke-vermilion motion-reduce:hidden"
                strokeWidth="3"
              />
            </g>
          ))}
        </svg>
        <ul>
          {[...boxes.values()].map(({ node, x, y, width: boxWidth }) => (
            <li
              key={node.id}
              className={`absolute flex -translate-x-1/2 flex-col items-center justify-center rounded-lg px-1.5 text-center tracking-[-0.03em] ${node.accent ? "bg-vermilion text-ink" : "bg-bone text-ink"}`}
              style={{ left: `${(x / width) * 100}%`, top: y, width: boxWidth, height: NODE }}
            >
              <span className="text-[0.82rem] leading-tight font-semibold sm:text-base">{node.label}</span>
              {node.note && <span className={`text-[0.68rem] leading-tight font-medium sm:text-[0.8rem] ${node.accent ? "" : "text-stone"}`}>{node.note}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
