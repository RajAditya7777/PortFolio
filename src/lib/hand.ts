export type Gesture = "open" | "peace" | "point" | "call";

type HandState = {
  gesture: Gesture;
  /** Icon on its display, on a 24 by 24 grid. Null shows the logo. */
  icon: string | null;
  /** Which side to lean towards: -1 left, 1 right. */
  side: number;
};

const REST: HandState = { gesture: "peace", icon: null, side: 0 };

/** What the footer's robot hand is doing. Read inside its render loop. */
export const hand: HandState = { ...REST };

/** Spread on a link to make the hand react to it, for pointer and keyboard alike. */
export function signals(state: Partial<HandState>) {
  const start = () => void Object.assign(hand, REST, state);
  const stop = () => void Object.assign(hand, REST);
  return { onPointerEnter: start, onPointerLeave: stop, onFocus: start, onBlur: stop };
}
