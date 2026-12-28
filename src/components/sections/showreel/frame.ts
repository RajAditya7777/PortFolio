export type Box = { left: number; top: number; width: number; height: number };

/** Where the film sits on screen: left, bottom, right and top edges as fractions, counted from the bottom left. */
export const getFrame = (screenWidth: number) => (screenWidth < 640 ? [0.05, 0.2, 0.95, 0.8] : [0.105, 0.068, 0.865, 0.947]);

/** The same place in CSS pixels, for a canvas of this size. */
export function frameBox(width: number, height: number): Box {
  const [left, bottom, right, top] = getFrame(width);
  return { left: left * width, top: (1 - top) * height, width: (right - left) * width, height: (top - bottom) * height };
}

/** The largest place the whole film fits, with the close button beside it or above it. */
export function openBox(ratio: number): Box {
  const { innerWidth: screenWidth, innerHeight: screenHeight } = window;
  const edge = screenWidth < 640 ? 12 : 24;
  const button = 76;
  const [width, top] = [
    [Math.min(screenWidth - button * 2, (screenHeight - edge * 2) * ratio), edge],
    [Math.min(screenWidth - edge * 2, (screenHeight - button * 2) * ratio), button],
  ].sort((a, b) => b[0] - a[0])[0];
  const height = width / ratio;
  return { left: (screenWidth - width) / 2, top: Math.max(top, (screenHeight - height) / 2), width, height };
}
