/** Distance between corners of the line, how finely its curves are cut, and how far it first strays, as a share of the band it runs in. */
const CORNER = 14;
const STEP = CORNER / 3;
const STRAY = 0.42;

export type Stop = { x: number; top: number; bottom: number; band: number };

/** The same "random" value for the same corner every time, so resizing never reshuffles the line. */
const random = (index: number) => {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
};
const noise = (y: number) => {
  const corner = Math.floor(y / CORNER);
  const from = corner ? random(corner) : 0;
  return from + (random(corner + 1) - from) * (y / CORNER - corner);
};
const smooth = (value: number) => value * value * (3 - 2 * value);

/**
 * One line past every project, like a model's training curve turned on its side: jumpy at the
 * start, steady by the end. It holds still beside a project and crosses over between two.
 */
export function createCurve(stops: Stop[], height: number) {
  const centre = (y: number) => {
    const after = stops.findIndex(({ bottom }) => y <= bottom);
    if (after < 0) return stops[stops.length - 1].x;
    const next = stops[after];
    if (after === 0 || y >= next.top) return next.x;
    const last = stops[after - 1];
    return last.x + (next.x - last.x) * smooth((y - last.bottom) / (next.top - last.bottom));
  };

  const count = Math.max(2, Math.ceil(height / STEP));
  const points = Array.from({ length: count + 1 }, (_, index) => {
    const y = (index / count) * height;
    const share = index / count;
    const stray = stops[0].band * STRAY * Math.max(0, 1 - share * 1.12) ** 1.7;
    return { x: centre(y) + noise(y) * stray, y };
  });

  /** Where the line is at a height, for the dot that draws it. */
  const at = (y: number) => {
    const place = Math.min(Math.max(y / height, 0), 1) * count;
    const index = Math.min(Math.floor(place), count - 1);
    return points[index].x + (points[index + 1].x - points[index].x) * (place - index);
  };

  return { path: `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`, at };
}
