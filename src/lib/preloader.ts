import { colors, toRgb } from "./colors";
import { bindFullscreenTriangle, createProgram, fitCanvas } from "./webgl";

/** Seconds for the droplets to go from the first dot to a fully open screen. */
export const FLOOD_DURATION = 0.86;

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

/**
 * Droplets sit on a square grid with every third diagonal left empty. They grow
 * outward from the centre, fuse with their neighbours into diagonal ribbons, and
 * the empty cells survive as holes until the very end. Inside is transparent.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uInk;
uniform vec3 uAccent;

const float SOFTNESS = 0.085;

float radiusAt(vec2 cell, float reach) {
  float dist = length(cell) * reach;
  float local = uTime - dist * 1.08;
  float open = 0.62 * smoothstep(-0.02, 0.27, local);
  float close = 0.34 * smoothstep(0.38, 0.84, uTime) * smoothstep(0.0, 0.26, local);
  return open + close;
}

void main() {
  float longSide = max(uResolution.x, uResolution.y);
  float cellSize = longSide / 23.0 * (1.0 + 0.24 * uTime);
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / cellSize;
  p += 0.05 * vec2(sin(p.y * 1.7 + uTime * 5.0), cos(p.x * 1.9 + uTime * 4.0));

  vec2 home = floor(p + 0.5);
  float reach = 1.0 / 23.0;
  float sum = 0.0;
  for (int y = -2; y <= 2; y++) {
    for (int x = -2; x <= 2; x++) {
      vec2 cell = home + vec2(float(x), float(y));
      if (mod(cell.x - cell.y, 3.0) > 1.5) continue;
      float r = radiusAt(cell, reach);
      if (r < 0.004) continue;
      sum += exp((r - length(p - cell)) / SOFTNESS);
    }
  }
  float d = -SOFTNESS * log(max(sum, 1e-9));

  float aa = 1.5 / cellSize;
  float inside = 1.0 - smoothstep(-aa, aa, d);

  // Oil-slick rim, kept inside the site's palette and shifting from cell to cell.
  float rim = 0.075 * (1.0 - smoothstep(0.42, 0.66, uTime));
  float band = clamp((d + rim) / max(rim * 2.0, 1e-4), 0.0, 1.0);
  float onRim = (1.0 - smoothstep(rim - aa, rim + aa, d)) * step(0.001, rim);
  float hue = 0.5 + 0.5 * sin(band * 3.0 + p.x * 0.9 + p.y * 1.3);
  vec3 slick = mix(vec3(0.55, 0.05, 0.12), uAccent, smoothstep(0.0, 0.55, hue));
  slick = mix(slick, vec3(1.0, 0.72, 0.25), smoothstep(0.6, 1.0, hue));

  float core = 1.0 - smoothstep(-rim - aa, -rim + aa, d);
  float alpha = 1.0 - mix(inside, core, step(0.001, rim));
  vec3 color = mix(uInk, slick, onRim);
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

/** Returns null when WebGL is unavailable so callers can fall back to a plain fade. */
export function createPreloader(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  const shader = gl && createProgram(gl, VERTEX, FRAGMENT);
  if (!gl || !shader) return null;

  gl.useProgram(shader.program);
  bindFullscreenTriangle(gl);
  gl.uniform3fv(shader.uniform("uInk"), toRgb(colors.ink));
  gl.uniform3fv(shader.uniform("uAccent"), toRgb(colors.vermilion));

  const draw = (time: number) => {
    gl.uniform1f(shader.uniform("uTime"), time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    draw,
    resize() {
      fitCanvas(canvas, 1.5);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(shader.uniform("uResolution"), canvas.width, canvas.height);
    },
  };
}
