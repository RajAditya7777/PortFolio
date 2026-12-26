import { useSyncExternalStore } from "react";

let covered = false;
const listeners = new Set<() => void>();

/** Call when something opaque or heavily blurred covers the page, and again when it leaves. */
export function setCovered(next: boolean) {
  covered = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** True while the page is covered, so 3D scenes can hold still and leave the power to what is on top. */
export const useCovered = () => useSyncExternalStore(subscribe, () => covered, () => false);
