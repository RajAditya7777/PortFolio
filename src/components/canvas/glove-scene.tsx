"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";
import { usePointer } from "@/hooks/use-pointer";
import { MOTION_REDUCED } from "@/lib/gsap";
import { useCovered } from "@/lib/cover";
import { hand, type Gesture } from "@/lib/hand";
import { Glove } from "./glove";
import { GloveDisplay } from "./glove-display";
import { StudioLights } from "./studio-lights";

const GLOVE_HEIGHT = 4;
/** Middle of the model above its origin. */
const GLOVE_MIDDLE = 0.13;
/** How much of the footer shows before the hand waves, and for how long it does. */
const GREETS_AT = 0.7;
const GREETING_SECONDS = 2;

function Rig({ still }: { still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const gesture = useRef<Gesture>("peace");
  const pointer = usePointer(!still);
  const greeted = useRef(still ? GREETING_SECONDS : 0);
  const swing = useRef(0);
  const tilt = useRef(0);

  useFrame(({ viewport, clock, gl }, delta) => {
    if (!group.current) return;
    const { position, rotation, scale } = group.current;
    const { damp, clamp } = THREE.MathUtils;
    const step = Math.min(delta, 0.05);
    const time = still ? 0 : clock.elapsedTime;

    // Climbs into place as the footer scrolls in.
    const { top, height } = gl.domElement.getBoundingClientRect();
    const shown = still ? 1 : clamp((window.innerHeight - top) / height, 0, 1);
    const hidden = (1 - shown) ** 2;

    if (shown > GREETS_AT) greeted.current += step;
    const greeting = greeted.current < GREETING_SECONDS && hand.gesture === "peace";
    gesture.current = greeting ? "open" : hand.gesture;

    // A wave to say hello, and a quicker shake for "call me".
    const waving = still ? 0 : greeting && shown > GREETS_AT ? 0.24 : hand.gesture === "call" ? 0.1 : 0;
    swing.current = damp(swing.current, waving, 6, step);

    const portrait = viewport.width < viewport.height;
    const size = (viewport.height * (portrait ? 0.35 : 0.6)) / GLOVE_HEIGHT;
    scale.setScalar(size);
    position.set(
      damp(position.x, hand.side * 0.12, 5, step),
      viewport.height * ((portrait ? 0.07 : 0.055) - hidden * 0.5) - GLOVE_MIDDLE * size + Math.sin(time * 1.1) * 0.04,
      0,
    );
    rotation.x = damp(rotation.x, pointer.current.y * 0.25, 5, step);
    rotation.y = damp(rotation.y, 0.12 + pointer.current.x * 0.6, 5, step);
    const lean = -0.04 - pointer.current.x * 0.08 - hand.side * 0.16;
    tilt.current = damp(tilt.current, lean, 5, step);
    rotation.z = tilt.current + Math.sin(time * (greeting ? 9 : 15)) * swing.current;
  });

  return (
    <group ref={group}>
      <Glove gestureRef={gesture}>
        <GloveDisplay />
      </Glove>
    </group>
  );
}

export default function GloveScene() {
  const [still] = useState(() => window.matchMedia(MOTION_REDUCED).matches);
  const [supported] = useState(() => document.createElement("canvas").getContext("webgl2") !== null);
  const covered = useCovered();
  if (!supported) return null;

  return (
    <Canvas flat frameloop={covered ? "never" : "always"} dpr={[1, 1.75]} camera={{ position: [0, 0, 12], fov: 28 }} style={{ pointerEvents: "none" }}>
      <StudioLights />
      <Rig still={still} />
    </Canvas>
  );
}
