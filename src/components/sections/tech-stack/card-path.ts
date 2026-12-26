import { gsap } from "@/lib/gsap";

/** A resting place: x and y from the centre in card widths, turn in degrees, opacity, size. */
type Slot = readonly [x: number, y: number, turn: number, opacity: number, size: number];

type Column = {
  /** Where this column starts in the stack, as a share of its length. */
  start: number;
  /** 1 moves up when the stack advances, -1 moves down. */
  direction: 1 | -1;
  /** From top to bottom. The middle entry is slot zero. */
  slots: readonly Slot[];
};

/**
 * Fixed, scattered places. Cards travel from one to the next, turning on the way. They leave
 * upwards by fading, and downwards by sliding under the footer.
 */
export const COLUMNS: readonly Column[] = [
  {
    start: 1 / 3,
    direction: -1,
    slots: [
      [-0.5, -1.7, -118, 0, 0.9],
      [-0.78, -0.5, -80, 1, 0.9],
      [-1.14, 0.68, -34, 1, 0.9],
      [-1.6, 2.1, 8, 1, 0.9],
      [-1.6, 2.1, 8, 0, 0.9],
    ],
  },
  {
    start: 2 / 3,
    direction: -1,
    slots: [
      [0.55, -1.85, -84, 0, 0.9],
      [0.84, -0.72, -30, 1, 0.9],
      [1.16, 0.2, 22, 1, 0.9],
      [0.92, 1.02, -36, 1, 0.9],
      [1.1, 2.2, -90, 1, 0.9],
    ],
  },
  {
    start: 0,
    direction: 1,
    slots: [
      [0.1, -2.05, 66, 0, 0.9],
      [0.02, -1.04, 26, 1, 0.9],
      [0, 0, -11, 1, 1.24],
      [-0.2, 0.96, 9, 1, 0.9],
      [-0.1, 2.2, 40, 1, 0.9],
    ],
  },
];

export const CENTRE = COLUMNS.length - 1;

/** Signed distance from slot zero, once the stack has moved on by `progress` cards. */
export function slotOf(column: Column, index: number, progress: number, count: number) {
  const distance = index - Math.round(column.start * count) - progress;
  return gsap.utils.wrap(-count / 2, count / 2, distance) * column.direction;
}

/** Position between two neighbouring slots. At `spread` 0 every card lies in one pile. */
export function place(column: Column, slot: number, spread = 1) {
  const last = column.slots.length - 1;
  const at = gsap.utils.clamp(0, last, slot + last / 2);
  const from = Math.min(Math.floor(at), last - 1);
  const [x, y, turn, opacity, size] = column.slots[from].map((value, axis) =>
    gsap.utils.interpolate(value, column.slots[from + 1][axis], at - from),
  );
  const shown = at < last && opacity > 0.001;
  return {
    transform: `translate(calc(var(--card) * ${(x * spread).toFixed(4)}), calc(var(--card) * ${(y * spread).toFixed(4)})) rotate(${(turn * (0.3 + spread * 0.7)).toFixed(2)}deg) scale(${size.toFixed(4)})`,
    // Solid for most of the way, so cards never look washed out.
    opacity: Number(Math.min(1, opacity * 2.5).toFixed(3)),
    visibility: shown ? ("visible" as const) : ("hidden" as const),
  };
}

/** The accent colour opens from the middle of a card as it reaches the centre. */
export const accent = (slot: number) =>
  `circle(${(gsap.utils.clamp(0, 1, 1.1 - Math.abs(slot) * 1.7) * 72).toFixed(2)}% at 50% 50%)`;

/** Vertical shift of a name in the masked readout, in lines. */
export const line = (slot: number) => `translateY(${(gsap.utils.clamp(-1, 1, slot) * 105).toFixed(2)}%)`;
