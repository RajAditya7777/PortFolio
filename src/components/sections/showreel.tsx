"use client";

import { useEffect, useRef } from "react";
import { useInView } from "@/hooks/use-in-view";
import { gsap } from "@/lib/gsap";
import { getReel } from "@/lib/reel";
import { EDGE_TILT, scrollState } from "@/lib/scroll-state";
import { bindFullscreenTriangle, createProgram, fitCanvas } from "@/lib/webgl";

const VERTEX = `
attribute vec2 position;
varying vec2 vUv;
void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }
`;

/**
 * The picture fills the screen and stays put: a framed panel, mirrored in shadow around it.
 * Only the part inside `uWindow`, the section's place on screen, is drawn. So the hero seems
 * to lift off the reel, and the next section to slide up over it.
 */
const FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uReel;
uniform vec2 uCover;
uniform vec4 uFrame;
uniform vec2 uWindow;
uniform float uVelocity;
uniform float uPixel;

vec2 mirror(vec2 p) { return 1.0 - abs(mod(p, 2.0) - 1.0); }

vec3 picture(vec2 p, float split) {
  vec2 q = (mirror(p) - 0.5) * uCover + 0.5;
  return vec3(
    texture2D(uReel, q + vec2(split, 0.0)).r,
    texture2D(uReel, q).g,
    texture2D(uReel, q - vec2(split, 0.0)).b
  );
}

void main() {
  // Scrolling tilts and bows the two edges, like sheets being pulled. The picture stays still.
  float x = vUv.x - 0.5;
  float edgeY = vUv.y + uVelocity * (${EDGE_TILT} * x + 0.35 * (0.25 - x * x));
  float edge = smoothstep(uWindow.x - uPixel, uWindow.x, edgeY) * (1.0 - smoothstep(uWindow.y, uWindow.y + uPixel, edgeY));

  vec2 p = (vUv - uFrame.xy) / (uFrame.zw - uFrame.xy);
  float split = 0.001 + abs(uVelocity) * 0.03;
  vec2 inside = step(vec2(0.0), p) * step(p, vec2(1.0));
  float framed = inside.x * inside.y;

  vec3 color = picture(p, split);
  vec2 away = max(max(-p, p - 1.0), 0.0);
  float shade = mix(0.42, 0.12, clamp(length(away) * 5.0, 0.0, 1.0));
  color *= mix(shade, 1.0, framed);
  gl_FragColor = vec4(color * edge, edge);
}
`;

export function Showreel() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const inView = useInView(section);

  useEffect(() => {
    const element = canvas.current;
    if (!inView || !element || !section.current) return;
    const opening = section.current;
    const gl = element.getContext("webgl", { alpha: true, antialias: false });
    const shader = gl && createProgram(gl, VERTEX, FRAGMENT);
    if (!gl || !shader) return;

    const { uniform } = shader;
    const reel = getReel();
    gl.useProgram(shader.program);
    bindFullscreenTriangle(gl);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);

    const resize = () => {
      fitCanvas(element, 1.5);
      gl.viewport(0, 0, element.width, element.height);
      gl.uniform1f(uniform("uPixel"), 1.5 / element.height);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const { clientWidth, clientHeight } = element;
      const { top, bottom } = opening.getBoundingClientRect();
      const narrow = clientWidth < 640;
      const frame = narrow ? [0.05, 0.2, 0.95, 0.8] : [0.105, 0.068, 0.865, 0.947];

      if (reel.update()) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, reel.element);
      }
      const { width, height } = reel.size();
      const ratio =
        ((frame[2] - frame[0]) * clientWidth) / ((frame[3] - frame[1]) * clientHeight) / (width / height);

      gl.uniform4fv(uniform("uFrame"), frame);
      gl.uniform2f(uniform("uCover"), Math.min(1, ratio), Math.min(1, 1 / ratio));
      gl.uniform2f(uniform("uWindow"), 1 - bottom / clientHeight, 1 - top / clientHeight);
      gl.uniform1f(uniform("uVelocity"), scrollState.bend);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gsap.ticker.add(draw);

    return () => {
      gsap.ticker.remove(draw);
      window.removeEventListener("resize", resize);
      // Fixed to the screen, so a leftover frame would cover the rest of the page.
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.deleteTexture(texture);
      gl.deleteProgram(shader.program);
    };
  }, [inView]);

  return (
    <section ref={section} id="showreel" aria-label="Showreel" className="h-lvh">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Showreel"
        className="pointer-events-none fixed inset-x-0 top-0 z-10 h-lvh w-full"
      />
    </section>
  );
}
