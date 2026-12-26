import type { CSSProperties } from "react";
import type { Tech } from "@/config/stack";
import { accent } from "./card-path";

/** Lengths inside a card are shares of its width, so every size prints the same. */
const unit = (share: number) => `calc(var(--card) * ${share})`;

function Logo({ index, className = "", style }: { index: number; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} style={style}>
      <use href={`#tech-${index}`} />
    </svg>
  );
}

type FaceProps = { tech: Tech; index: number };

/** The logo, far too big for the card, running off its edge. */
function Cropped({ tech, index }: FaceProps) {
  return (
    <>
      <Logo index={index} className="absolute" style={{ width: unit(0.74), right: unit(-0.2), top: unit(0.07) }} />
      <span className="absolute" style={{ left: unit(0.06), bottom: unit(0.055) }}>
        {tech.name}
      </span>
    </>
  );
}

/** The name set as wide as the card. */
function Poster({ tech, index }: FaceProps) {
  return (
    <>
      <span
        className="absolute leading-none tracking-[-0.06em] whitespace-nowrap"
        style={{ fontSize: unit(Math.min(0.27, 1.6 / tech.name.length)), left: unit(0.05), top: unit(0.05) }}
      >
        {tech.name}
      </span>
      <Logo index={index} className="absolute" style={{ width: unit(0.2), right: unit(0.06), bottom: unit(0.06) }} />
      <span className="absolute" style={{ left: unit(0.06), bottom: unit(0.055) }}>
        {tech.kind}
      </span>
    </>
  );
}

/** A sheet of stamps, with one row picked out. */
function Pattern({ index }: FaceProps) {
  return (
    <div className="absolute grid grid-cols-5" style={{ inset: unit(0.055), gap: unit(0.045) }}>
      {Array.from({ length: 15 }, (_, cell) => (
        <Logo key={cell} index={index} className={`m-auto w-full ${(cell * 2 + Math.floor(cell / 5)) % 5 === index % 5 ? "" : "opacity-25"}`} />
      ))}
    </div>
  );
}

/** One logo, centred, with the details in the corners. */
function Label({ tech, index }: FaceProps) {
  return (
    <>
      <span className="absolute" style={{ left: unit(0.06), top: unit(0.055) }}>
        {tech.name}
      </span>
      <span className="absolute" style={{ right: unit(0.06), bottom: unit(0.055) }}>
        {tech.kind}
      </span>
      <Logo index={index} className="absolute inset-0 m-auto" style={{ width: unit(0.32) }} />
    </>
  );
}

const FACES = [Label, Cropped, Poster, Pattern];

type CardProps = FaceProps & {
  column: number;
  dark: boolean;
  /** Distance from the centre place, for cards that take the accent colour there. */
  slot?: number;
  style: CSSProperties;
};

export function Card({ tech, index, column, dark, slot, style }: CardProps) {
  // Stepping by column keeps neighbouring cards from sharing a design.
  const Face = FACES[(index + column) % FACES.length];

  return (
    <div
      data-column={column}
      className={`absolute overflow-hidden leading-none font-semibold tracking-[-0.03em] will-change-transform ${dark ? "bg-ink text-white" : "bg-white text-ink"}`}
      style={{
        width: unit(1),
        height: unit(0.64),
        left: unit(-0.5),
        top: unit(-0.32),
        borderRadius: unit(0.055),
        fontSize: unit(0.052),
        boxShadow: `0 ${unit(0.012)} ${unit(0.03)} rgb(14 14 12 / 0.14), 0 ${unit(0.05)} ${unit(0.13)} rgb(14 14 12 / 0.2)`,
        ...style,
      }}
    >
      <Face tech={tech} index={index} />
      {/* A lit edge, so dark cards stay separate where they overlap. */}
      <div className={`absolute inset-0 rounded-[inherit] border ${dark ? "border-white/20" : "border-ink/5"}`} />
      {slot !== undefined && (
        <div data-accent className="absolute inset-0 bg-vermilion text-ink" style={{ clipPath: accent(slot) }}>
          <Face tech={tech} index={index} />
        </div>
      )}
    </div>
  );
}
