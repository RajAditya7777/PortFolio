"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { useInView } from "@/hooks/use-in-view";
import { useCovered } from "@/lib/cover";
import { usePointer } from "@/hooks/use-pointer";
import { MOTION_REDUCED } from "@/lib/gsap";
import { introState } from "@/lib/intro-state";
import { DevicePass, type Stage } from "./device-pass";
import { GameConsole } from "./devices/game-console";
import { PocketTerminal } from "./devices/pocket-terminal";
import { RetroComputer } from "./devices/retro-computer";
import { StudioLights } from "./studio-lights";

/** The game console's height in scene units. The others are scaled to sit well beside it. */
const DEVICE_HEIGHT = 4;
/**
 * Order of appearance, with each size on wide and on tall screens. `drop` lowers a device on
 * wide screens: the terminal is short, so it can sit clear of the tagline.
 */
const DEVICES = [
  { Device: GameConsole, landscape: 1, portrait: 1, drop: 0 },
  { Device: PocketTerminal, landscape: 0.92, portrait: 0.78, drop: 0.5 },
  { Device: RetroComputer, landscape: 0.93, portrait: 0.9, drop: 0 },
];
/** Seconds after the name appears that printing starts, and how long it takes. */
const PRINT_DELAY = 0.18;
const PRINT_DURATION = 0.5;
/** Seconds each device stays, and how long the change to the next one takes. */
const HOLD = 9;
const SWAP_DURATION = 0.95;

/**
 * Portrait screens stack the console under the name. Returns its height and centre as
 * fractions of the screen, using only the room the name and tagline (see hero.tsx) leave.
 */
function fitPortrait(width: number, height: number) {
  const textBottom = Math.max(120, height * 0.175) + width * 0.138 + 105;
  const room = height * 0.96 - textBottom;
  return {
    // The tilt and perspective make the console draw about 8% taller than its size.
    height: Math.min(width * 0.98, room / 1.08) / height,
    centre: Math.max(0.6, (textBottom + room / 2) / height),
  };
}

type SceneProps = {
  onReady: () => void;
};

const hasWebGL = () => document.createElement("canvas").getContext("webgl2") !== null;

type RigProps = SceneProps & { still: boolean; stageRef: RefObject<Stage> };

function Rig({ onReady, still, stageRef }: RigProps) {
  const group = useRef<THREE.Group>(null);
  const pointer = usePointer(!still);
  const frames = useRef(0);
  /** Own timers: the canvas clock restarts from zero whenever the hero scrolls back into view. */
  const elapsed = useRef(0);
  const revealedFor = useRef(0);
  const held = useRef(0);

  useFrame(({ viewport, size: screen }, delta) => {
    if (!group.current) return;
    // By the third frame the shaders are compiled and the first draws are done.
    if (++frames.current === 3) onReady();
    const { position, rotation, scale } = group.current;
    const { damp } = THREE.MathUtils;
    const step = Math.min(delta, 0.05);

    elapsed.current += step;
    // Counted from this scene's own first visible frame, so a late load still prints in.
    if (introState.revealed) revealedFor.current += step;
    const age = revealedFor.current;
    const progress = still ? 1 : THREE.MathUtils.clamp((age - PRINT_DELAY) / PRINT_DURATION, 0, 1);
    // Runs past 1 so the torn edge clears the bottom of the frame.
    const stage = stageRef.current;
    stage.print = progress * 1.3;
    const settle = still ? 1 : 1 - Math.exp(-age * 2.6);

    // Counted in frames shown, so the devices wait while the hero is off screen.
    if (progress === 1 && !still) held.current += step;
    if (stage.next === null && held.current > HOLD) stage.next = (stage.current + 1) % DEVICES.length;
    if (stage.next !== null) {
      stage.swap = (held.current - HOLD) / SWAP_DURATION;
      if (stage.swap >= 1) {
        stage.current = stage.next;
        stage.next = null;
        stage.swap = held.current = 0;
      }
    }
    const dip = Math.sin(Math.PI * stage.swap);

    const portrait = viewport.width < viewport.height;
    const time = still ? 0 : elapsed.current;
    const fit = portrait ? fitPortrait(screen.width, screen.height) : { height: 0.52, centre: 0.625 };
    const size = (viewport.height * fit.height) / DEVICE_HEIGHT;
    scale.setScalar(size * (0.9 + settle * 0.1 - dip * 0.05));
    stage.devices.forEach((device, index) => {
      if (!device) return;
      device.scale.setScalar(DEVICES[index][portrait ? "portrait" : "landscape"]);
      device.position.y = portrait ? 0 : -DEVICES[index].drop;
    });
    stage.bottom = 1 - fit.centre - fit.height * 0.58;
    stage.top = 1 - fit.centre + fit.height * 0.62;

    position.x = 0;
    position.y = viewport.height * (0.5 - fit.centre - (1 - settle) * 0.1 - dip * 0.015) + Math.sin(time * 0.9) * 0.04;

    rotation.x = damp(rotation.x, -0.1 + pointer.current.y * 0.2, 4, step);
    rotation.y = damp(rotation.y, 0.3 - pointer.current.x * 0.55 * (portrait ? 0 : 1), 4, step);
    rotation.z = -0.07 - (1 - settle) * 0.16 + Math.sin(time * 0.6) * 0.012 + dip * 0.07;
  });

  return (
    <group ref={group}>
      {DEVICES.map(({ Device }, index) => (
        <group
          key={index}
          ref={(device) => {
            stageRef.current.devices[index] = device;
          }}
        >
          <Device />
        </group>
      ))}
    </group>
  );
}

export default function ConsoleScene({ onReady }: SceneProps) {
  const wrapper = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage>({ devices: [], current: 0, next: null, swap: 0, print: 0, bottom: 0, top: 1 });
  const inView = useInView(wrapper);
  const covered = useCovered();
  const [still] = useState(() => window.matchMedia(MOTION_REDUCED).matches);
  const [supported] = useState(hasWebGL);

  if (!supported) return null;

  return (
    <div ref={wrapper} className="size-full">
      <Canvas
        flat
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 12], fov: 28 }}
        frameloop={inView && !covered ? "always" : "never"}
        gl={{ alpha: true, antialias: false, powerPreference: "high-performance" }}
        style={{ pointerEvents: "none" }}
      >
        <StudioLights />
        <Rig onReady={onReady} still={still} stageRef={stageRef} />
        <DevicePass stageRef={stageRef} />
      </Canvas>
    </div>
  );
}
