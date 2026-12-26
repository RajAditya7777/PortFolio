import { bindFullscreenTriangle, createProgram } from "./webgl";

const VERTEX = `#version 300 es
in vec2 position;
out vec2 uv;
void main() { uv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }
`;

const HEAD = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
`;

/** Adds a soft capsule from the last pointer position to the current one. */
const SPLAT = `${HEAD}
uniform sampler2D uTarget;
uniform vec2 uFrom, uTo;
uniform vec3 uValue;
uniform float uRadius, uAspect, uMaxBlend;
void main() {
  vec2 scale = vec2(uAspect, 1.0);
  vec2 p = (uv - uFrom) * scale;
  vec2 line = (uTo - uFrom) * scale;
  float along = clamp(dot(p, line) / max(dot(line, line), 1e-9), 0.0, 1.0);
  float d = length(p - line * along);
  float amount = exp(-(d * d) / (uRadius * uRadius));
  vec4 base = texture(uTarget, uv);
  vec4 added = base + vec4(uValue * amount, 0.0);
  result = mix(added, max(base, vec4(uValue * amount, 1.0)), uMaxBlend);
}`;

const ADVECT = `${HEAD}
uniform sampler2D uVelocity, uSource;
uniform float uDt, uDecay, uAspect;
void main() {
  vec2 velocity = texture(uVelocity, uv).xy / vec2(uAspect, 1.0);
  result = texture(uSource, uv - uDt * velocity) * uDecay;
}`;

const DIVERGENCE = `${HEAD}
uniform sampler2D uVelocity;
uniform vec2 uTexel;
void main() {
  float l = texture(uVelocity, uv - vec2(uTexel.x, 0.0)).x;
  float r = texture(uVelocity, uv + vec2(uTexel.x, 0.0)).x;
  float b = texture(uVelocity, uv - vec2(0.0, uTexel.y)).y;
  float t = texture(uVelocity, uv + vec2(0.0, uTexel.y)).y;
  result = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`;

const PRESSURE = `${HEAD}
uniform sampler2D uPressure, uDivergence;
uniform vec2 uTexel;
void main() {
  float l = texture(uPressure, uv - vec2(uTexel.x, 0.0)).x;
  float r = texture(uPressure, uv + vec2(uTexel.x, 0.0)).x;
  float b = texture(uPressure, uv - vec2(0.0, uTexel.y)).x;
  float t = texture(uPressure, uv + vec2(0.0, uTexel.y)).x;
  result = vec4(0.25 * (l + r + b + t - texture(uDivergence, uv).x), 0.0, 0.0, 1.0);
}`;

const PROJECT = `${HEAD}
uniform sampler2D uPressure, uVelocity;
uniform vec2 uTexel;
void main() {
  float l = texture(uPressure, uv - vec2(uTexel.x, 0.0)).x;
  float r = texture(uPressure, uv + vec2(uTexel.x, 0.0)).x;
  float b = texture(uPressure, uv - vec2(0.0, uTexel.y)).x;
  float t = texture(uPressure, uv + vec2(0.0, uTexel.y)).x;
  result = vec4(texture(uVelocity, uv).xy - 0.5 * vec2(r - l, t - b), 0.0, 1.0);
}`;

/** Hard-edged ink. Below uSplitY it switches colour, for the footer. */
const DISPLAY = `${HEAD}
uniform sampler2D uDye;
uniform vec3 uTop, uBottom;
uniform float uSplitY;
void main() {
  float dye = texture(uDye, uv).x;
  float edge = max(fwidth(dye), 1e-4);
  float alpha = smoothstep(0.32 - edge, 0.32 + edge, dye);
  result = vec4((uv.y > uSplitY ? uTop : uBottom) * alpha, alpha);
}`;

type Target = { texture: WebGLTexture; buffer: WebGLFramebuffer; width: number; height: number };
type Swap = { read: Target; write: Target; flip: () => void };
type Point = { x: number; y: number };
type Rgb = [number, number, number];

const SIM_HEIGHT = 128;
const DYE_HEIGHT = 540;
const PRESSURE_STEPS = 12;

/** A small Navier-Stokes solver: velocity, pressure projection, and an ink layer. */
export function createFluid(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false });
  if (!context?.getExtension("EXT_color_buffer_float")) return null;
  const gl = context;
  gl.getExtension("OES_texture_float_linear");

  const build = (fragment: string) => createProgram(gl, VERTEX, fragment);
  const splat = build(SPLAT);
  const advect = build(ADVECT);
  const divergence = build(DIVERGENCE);
  const pressure = build(PRESSURE);
  const project = build(PROJECT);
  const display = build(DISPLAY);
  if (!splat || !advect || !divergence || !pressure || !project || !display) return null;
  bindFullscreenTriangle(gl);

  type Shader = typeof splat;
  let aspect = 1;
  let targets: { velocity: Swap; dye: Swap; pressure: Swap; divergence: Target } | null = null;

  const createTarget = (width: number, height: number): Target => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, buffer, width, height };
  };

  const createSwap = (width: number, height: number): Swap => {
    const swap: Swap = {
      read: createTarget(width, height),
      write: createTarget(width, height),
      flip: () => {
        [swap.read, swap.write] = [swap.write, swap.read];
      },
    };
    return swap;
  };

  const release = (target: Target) => {
    gl.deleteTexture(target.texture);
    gl.deleteFramebuffer(target.buffer);
  };

  const run = (shader: Shader, target: Target | null, textures: Record<string, Target>, setup?: () => void) => {
    gl.useProgram(shader.program);
    Object.entries(textures).forEach(([name, source], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, source.texture);
      gl.uniform1i(shader.uniform(name), unit);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null);
    gl.viewport(0, 0, target?.width ?? canvas.width, target?.height ?? canvas.height);
    if (target) gl.uniform2f(shader.uniform("uTexel"), 1 / target.width, 1 / target.height);
    gl.uniform1f(shader.uniform("uAspect"), aspect);
    setup?.();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const addSplat = (swap: Swap, from: Point, to: Point, value: Rgb, radius: number, maxBlend: boolean) => {
    run(splat, swap.write, { uTarget: swap.read }, () => {
      gl.uniform2f(splat.uniform("uFrom"), from.x, from.y);
      gl.uniform2f(splat.uniform("uTo"), to.x, to.y);
      gl.uniform3fv(splat.uniform("uValue"), value);
      gl.uniform1f(splat.uniform("uRadius"), radius);
      gl.uniform1f(splat.uniform("uMaxBlend"), maxBlend ? 1 : 0);
    });
    swap.flip();
  };

  return {
    resize() {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      aspect = canvas.width / canvas.height;
      if (targets) {
        const { velocity, dye, pressure: p } = targets;
        [velocity.read, velocity.write, dye.read, dye.write, p.read, p.write, targets.divergence].forEach(release);
      }
      const simWidth = Math.round(SIM_HEIGHT * aspect);
      targets = {
        velocity: createSwap(simWidth, SIM_HEIGHT),
        dye: createSwap(Math.round(DYE_HEIGHT * aspect), DYE_HEIGHT),
        pressure: createSwap(simWidth, SIM_HEIGHT),
        divergence: createTarget(simWidth, SIM_HEIGHT),
      };
    },
    /** Points are in 0-1 with y up. Radius is a fraction of the canvas height. */
    stir(from: Point, to: Point, dt: number, radius: number) {
      if (!targets) return;
      const force: Rgb = [((to.x - from.x) * aspect * 0.5) / dt, ((to.y - from.y) * 0.5) / dt, 0];
      addSplat(targets.velocity, from, to, force, radius * 1.3, false);
      addSplat(targets.dye, from, to, [1, 0, 0], radius, true);
    },
    step(dt: number) {
      if (!targets) return;
      const { velocity, dye, pressure: p, divergence: div } = targets;

      run(advect, velocity.write, { uVelocity: velocity.read, uSource: velocity.read }, () => {
        gl.uniform1f(advect.uniform("uDt"), dt);
        gl.uniform1f(advect.uniform("uDecay"), Math.exp(-dt * 2.6));
      });
      velocity.flip();

      run(divergence, div, { uVelocity: velocity.read });
      for (let i = 0; i < PRESSURE_STEPS; i++) {
        run(pressure, p.write, { uPressure: p.read, uDivergence: div });
        p.flip();
      }
      run(project, velocity.write, { uPressure: p.read, uVelocity: velocity.read });
      velocity.flip();

      run(advect, dye.write, { uVelocity: velocity.read, uSource: dye.read }, () => {
        gl.uniform1f(advect.uniform("uDt"), dt);
        gl.uniform1f(advect.uniform("uDecay"), Math.exp(-dt * 1.7));
      });
      dye.flip();
    },
    draw(top: Rgb, bottom: Rgb, splitY: number) {
      if (!targets) return;
      run(display, null, { uDye: targets.dye.read }, () => {
        gl.uniform3fv(display.uniform("uTop"), top);
        gl.uniform3fv(display.uniform("uBottom"), bottom);
        gl.uniform1f(display.uniform("uSplitY"), splitY);
      });
    },
  };
}
