"use client";

import { useFBO } from "@react-three/drei";
import { createPortal, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { scrollState } from "@/lib/scroll-state";
import { Cursors } from "./cursors";
import { VANISH } from "./vanish";

export type Stage = {
  /** One group per device, in the order they appear. */
  devices: (THREE.Group | null)[];
  current: number;
  /** The device taking over, while a swap is running. */
  next: number | null;
  /** Progress of the swap, 0 to 1. */
  swap: number;
  /** Progress of the first print-in, 0 to 1.3. */
  print: number;
  /** Bottom and top of the devices, as fractions of the canvas from its lower edge. */
  bottom: number;
  top: number;
};

const VERTEX = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * Two effects share this pass.
 *
 * Print: the first device appears from top to bottom out of a pale ghost, in sheared
 * columns with split colours.
 *
 * Swap: one device vanishes into the next, see vanish.ts.
 */
const FRAGMENT = `
#define PICTURE(picture, uv) texture2D(picture, uv)
#define KEEP 1.0
#define SPREAD 1.0
varying vec2 vUv;
uniform sampler2D uCurrent;
uniform sampler2D uNext;
uniform float uPrint;
uniform float uSplit;
uniform float uSwap;
uniform float uTime;
uniform vec2 uSize;
uniform vec2 uBounds;

float hash(float n) { return fract(sin(n * 91.345) * 47453.545); }

${VANISH}
vec4 printed() {
  float line = 1.0 - uPrint;
  float below = line - vUv.y;
  float column = floor(vUv.x * 160.0);
  float tear = (hash(column) - 0.35) * 0.09;
  float band = smoothstep(-0.10, 0.02, below) * (1.0 - smoothstep(0.02, 0.20, below));
  float shown = 1.0 - smoothstep(-0.02, 0.10, below + tear);

  vec2 uv = vUv;
  uv.x += band * (hash(column + 7.0) - 0.5) * 0.02;
  uv.y += band * (0.03 + tear);
  vec4 color = split(uCurrent, uv, vec2(uSplit + band * 0.012, 0.0));

  float ghost = texture2D(uCurrent, uv).a * (1.0 - shown) * 0.34 * smoothstep(0.0, 0.12, uPrint);
  return color * shown + vec4(vec3(ghost), ghost);
}

void main() {
  vec4 color;
  if (uSwap <= 0.0) {
    color = printed();
  } else {
    color = swapped();
  }

  gl_FragColor = vec4(color.a > 0.0 ? color.rgb / color.a : vec3(0.0), color.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}
`;

/** Takes over rendering: draws the devices off-screen, then composites them with the effects. */
export function DevicePass({ stageRef }: { stageRef: RefObject<Stage> }) {
  const current = useFBO({ samples: 4, type: THREE.HalfFloatType });
  const next = useFBO({ samples: 2, type: THREE.HalfFloatType });
  const [overlay] = useState(() => new THREE.Scene());
  const [camera] = useState(() => new THREE.Camera());
  const material = useRef<THREE.ShaderMaterial>(null);
  const frames = useRef(0);
  const uniforms = useMemo(
    () => ({
      uCurrent: { value: current.texture },
      uNext: { value: next.texture },
      uPrint: { value: 0 },
      uSplit: { value: 0 },
      uSwap: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: new THREE.Vector2(1, 1) },
      uBounds: { value: new THREE.Vector2(0, 1) },
    }),
    [current, next],
  );

  useFrame(({ gl, scene, camera: view, size, clock }) => {
    const stage = stageRef.current;
    if (material.current) {
      const { uPrint, uSplit, uSwap, uTime, uSize, uBounds } = material.current.uniforms;
      uPrint.value = stage.print;
      uSplit.value = 0.0008 + Math.min(Math.abs(scrollState.velocity) * 0.00006, 0.0025);
      uSwap.value = stage.next === null ? 0 : Math.max(stage.swap, 0.0001);
      uTime.value = clock.elapsedTime;
      uSize.value.set(size.width, size.height);
      uBounds.value.set(stage.bottom, stage.top);
    }

    const draw = (target: THREE.WebGLRenderTarget, isShown: (index: number) => boolean) => {
      stage.devices.forEach((device, index) => {
        if (device) device.visible = isShown(index);
      });
      gl.setRenderTarget(target);
      gl.clear();
      gl.render(scene, view);
    };
    // The first frames, hidden by the preloader, draw every device so that no swap has to
    // wait for shaders or textures later.
    const warmingUp = ++frames.current <= 2;
    if (warmingUp || stage.next !== null) draw(next, (index) => warmingUp || index === stage.next);
    draw(current, (index) => index === stage.current);
    // Leaves both devices switched on, which keeps their screens running.
    if (stage.next !== null) stage.devices[stage.next]!.visible = true;

    gl.setRenderTarget(null);
    gl.clear();
    gl.render(overlay, camera);
  }, 1);

  return createPortal(
    <>
      <mesh frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={material}
          vertexShader={VERTEX}
          fragmentShader={FRAGMENT}
          uniforms={uniforms}
          transparent
          premultipliedAlpha
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <Cursors />
    </>,
    overlay,
  );
}
