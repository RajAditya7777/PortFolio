import { useLayoutEffect, useState } from "react";

/**
 * Next.js keeps a page you leave alive but hidden, and a WebGL canvas can't come back from that.
 * Counts how often this page was left: use it as the canvas's `key` to start a fresh one.
 */
export function useVisit() {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((count) => count + 1), []);
  return visit;
}
