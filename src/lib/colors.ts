/** Mirrors the tokens in globals.css, for canvas and WebGL code that can't read CSS. */
export const colors = {
  bone: "#e4e2dd",
  ink: "#0e0e0c",
  vermilion: "#ff4a1c",
} as const;

export function toRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
