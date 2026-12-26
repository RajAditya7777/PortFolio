"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type * as THREE from "three";
import type { Gesture } from "@/lib/hand";

type Vec3 = [number, number, number];

const Leather = ({ dark = false }: { dark?: boolean }) => (
  <meshPhysicalMaterial color={dark ? "#1c1a17" : "#4a443b"} roughness={0.42} metalness={0.25} clearcoat={0.5} clearcoatRoughness={0.35} />
);

type SegmentProps = {
  length: number;
  radius: number;
  jointRef: (joint: THREE.Group | null) => void;
  children?: React.ReactNode;
};

/** One padded finger section ending in a dark joint, with the next section nested inside. */
function Segment({ length, radius, jointRef, children }: SegmentProps) {
  return (
    <group ref={jointRef}>
      <mesh position-y={length / 2} scale={[1, 1, 0.92]}>
        <capsuleGeometry args={[radius, length * 0.72, 10, 28]} />
        <Leather />
      </mesh>
      <mesh position={[0, length * 0.5, radius * 0.62]} scale={[1, 1, 0.5]}>
        <capsuleGeometry args={[radius * 0.62, length * 0.42, 8, 20]} />
        <Leather dark />
      </mesh>
      {children && (
        <group position-y={length}>
          <mesh rotation-x={Math.PI / 2} scale={[1, 1, 0.42]}>
            <torusGeometry args={[radius * 0.86, radius * 0.24, 12, 32]} />
            <Leather dark />
          </mesh>
          {children}
        </group>
      )}
    </group>
  );
}

/** Direction of a whole finger, then how far each of its joints curls. */
type FingerPose = { turn: Vec3; bends: number[] };

const CURLED = [-1.25, -1.5, -1.1];
const STRAIGHT = [0.05, -0.04, -0.06];
const up = (lean: number): FingerPose => ({ turn: [0, 0, lean], bends: STRAIGHT });
const down = (lean: number): FingerPose => ({ turn: [0, 0, lean], bends: CURLED });
const TUCKED: FingerPose = { turn: [-0.5, 0.5, 0.75], bends: [0, -0.7] };

/** Thumb, index, middle, ring, little finger. */
const GESTURES: Record<Gesture, FingerPose[]> = {
  open: [{ turn: [-0.1, 0.2, 0.95], bends: [0, -0.15] }, up(0.24), up(0.05), up(-0.13), up(-0.34)],
  peace: [TUCKED, up(0.2), up(-0.13), down(-0.1), down(-0.2)],
  point: [TUCKED, up(0.06), down(0), down(-0.1), down(-0.2)],
  call: [{ turn: [0, 0.1, 1.15], bends: [0, 0.05] }, down(0.12), down(0), down(-0.1), up(-0.62)],
};

/** Base position, section lengths and radii, in the same order. */
const FINGERS: { position: Vec3; lengths: number[]; radii: number[] }[] = [
  { position: [-0.62, -0.32, -0.12], lengths: [0.6, 0.44], radii: [0.22, 0.19] },
  ...(
    [
      [[-0.44, 0.62, 0], 1],
      [[-0.06, 0.68, 0], 1.1],
      [[0.27, 0.62, 0], 0.86],
      [[0.56, 0.52, 0], 0.74],
    ] as [Vec3, number][]
  ).map(([position, size]) => ({
    position,
    lengths: [0.72 * size, 0.52 * size, 0.4 * size],
    radii: [0.2, 0.185, 0.17],
  })),
];

type FingerProps = { index: number; gestureRef: RefObject<Gesture> };

function Finger({ index, gestureRef }: FingerProps) {
  const { position, lengths, radii } = FINGERS[index];
  const base = useRef<THREE.Group>(null);
  const joints = useRef<(THREE.Group | null)[]>([]);
  const placed = useRef(false);

  useFrame((_, delta) => {
    if (!base.current) return;
    const { turn, bends } = GESTURES[gestureRef.current][index];
    // Each finger follows a touch later than the one before it.
    const ease = placed.current ? 1 - Math.exp(-(11 - index * 1.2) * Math.min(delta, 0.05)) : 1;
    placed.current = true;
    const { rotation } = base.current;
    rotation.x += (turn[0] - rotation.x) * ease;
    rotation.y += (turn[1] - rotation.y) * ease;
    rotation.z += (turn[2] - rotation.z) * ease;
    joints.current.forEach((joint, section) => {
      if (joint) joint.rotation.x += (bends[section] - joint.rotation.x) * ease;
    });
  });

  // Built from the tip down, so every section holds the ones after it.
  const sections = lengths.reduceRight<React.ReactNode>(
    (tip, length, section) => (
      <Segment
        length={length}
        radius={radii[section]}
        jointRef={(joint) => {
          joints.current[section] = joint;
        }}
      >
        {tip}
      </Segment>
    ),
    null,
  );

  return (
    <group ref={base} position={position}>
      {sections}
    </group>
  );
}

type GloveProps = {
  gestureRef: RefObject<Gesture>;
  /** Drawn on the back of the hand. */
  children?: React.ReactNode;
};

/** A robot hand seen from the back, about 4 units tall. It moves between gestures. */
export function Glove({ gestureRef, children }: GloveProps) {
  return (
    <group position-y={-0.35}>
      <RoundedBox args={[1.42, 1.45, 0.62]} radius={0.28} smoothness={8}>
        <Leather />
      </RoundedBox>
      {[-0.51, -0.17, 0.17, 0.51].map((x) => (
        <mesh key={x} position={[x, 0.56, 0.24]} scale={[1, 0.9, 0.62]}>
          <sphereGeometry args={[0.2, 28, 20]} />
          <Leather dark />
        </mesh>
      ))}

      {FINGERS.map((_, index) => (
        <Finger key={index} index={index} gestureRef={gestureRef} />
      ))}

      {/* Wrist strap and the small display on the back of the hand */}
      <RoundedBox args={[1.5, 0.2, 0.7]} radius={0.09} position-y={0.24}>
        <Leather dark />
      </RoundedBox>
      <RoundedBox args={[0.86, 0.58, 0.12]} radius={0.05} position={[0, -0.22, 0.32]}>
        <meshPhysicalMaterial color="#080807" roughness={0.12} clearcoat={1} />
      </RoundedBox>
      {children}

      <mesh position-y={-1.12} scale={[1, 1, 0.72]}>
        <cylinderGeometry args={[0.6, 0.7, 0.86, 48]} />
        <Leather />
      </mesh>
      {[-0.78, -1.52].map((y, index) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2} scale={[1, 0.72, 1]}>
          <torusGeometry args={[index ? 0.7 : 0.6, 0.075, 14, 56]} />
          <Leather dark />
        </mesh>
      ))}
    </group>
  );
}
