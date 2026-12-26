"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { colors } from "@/lib/colors";
import { BLACK, Chip, createBoardTexture, createFrame, GOLD, Knob, NamePlate, Screen, Shell } from "./parts";

const WIDTH = 3.7;
const HEIGHT = 3.7;
const DEPTH = 1.3;
/** The shell reaches back from the face, so the face sits at the same depth as the other devices. */
const SHELL_Z = 0.22 - DEPTH / 2;

/** A chunky all-in-one desktop computer in the same clear shell. */
export function RetroComputer() {
  const board = useMemo(() => createBoardTexture(1024, 700), []);
  const bezel = useMemo(() => createFrame([3.34, 2.6, 0.16], [3.0, 2.26, 0.16], 0.2, 0.06), []);
  const gasket = useMemo(() => createFrame([3.08, 2.34, 0.18], [2.88, 2.14, 0.18], 0.1, 0.02), []);
  useEffect(
    () => () => [board, bezel, gasket].forEach((resource) => resource.dispose()),
    [board, bezel, gasket],
  );

  return (
    // Nudged right, because the visible side makes it look off centre.
    <group position-x={0.16}>
      <mesh position-z={0.012}>
        <planeGeometry args={[WIDTH - 0.24, HEIGHT - 0.24]} />
        <meshStandardMaterial map={board} roughness={0.45} metalness={0.35} />
      </mesh>
      <RoundedBox args={[WIDTH - 0.22, HEIGHT - 0.22, 0.08]} radius={0.035} position-z={-0.035}>
        <meshStandardMaterial color="#2a2926" roughness={0.6} />
      </RoundedBox>
      {/* The picture tube, seen through the sides */}
      <mesh position={[0, 0.4, -0.5]} rotation={[Math.PI / 2, Math.PI / 4, 0]} scale={[1, 1, 0.8]}>
        <cylinderGeometry args={[1.9, 0.7, 0.85, 4]} />
        <meshStandardMaterial color="#35322c" roughness={0.45} metalness={0.4} />
      </mesh>
      <RoundedBox args={[WIDTH - 0.3, HEIGHT - 0.3, 0.06]} radius={0.03} position-z={0.26 - DEPTH}>
        <meshStandardMaterial color="#2a2926" roughness={0.6} />
      </RoundedBox>
      <group position-z={SHELL_Z}>
        <Shell width={WIDTH} height={HEIGHT} depth={DEPTH} />
      </group>

      <mesh geometry={bezel} position={[0, 0.42, 0.2]}>
        <meshPhysicalMaterial color="#f4f3ef" roughness={0.24} metalness={0.2} clearcoat={1} />
      </mesh>
      <mesh geometry={gasket} position={[0, 0.42, 0.2]}>
        <meshPhysicalMaterial color={BLACK} roughness={0.25} clearcoat={0.8} />
      </mesh>
      <Screen program="website" width={2.94} height={2.2} bulge={0.1} position={[0, 0.42, 0.17]} />

      {/* Chin: floppy drive, dial, plate */}
      <RoundedBox args={[1.42, 0.46, 0.14]} radius={0.04} position={[0.84, -1.32, 0.15]}>
        <meshPhysicalMaterial color="#c9c7c1" roughness={0.3} clearcoat={0.7} />
      </RoundedBox>
      <RoundedBox args={[1.2, 0.07, 0.03]} radius={0.014} position={[0.84, -1.25, 0.22]}>
        <meshStandardMaterial color="#050505" roughness={0.6} />
      </RoundedBox>
      <RoundedBox args={[0.2, 0.1, 0.06]} radius={0.02} position={[1.34, -1.42, 0.23]}>
        <meshPhysicalMaterial color={colors.vermilion} roughness={0.35} clearcoat={0.7} />
      </RoundedBox>
      <NamePlate width={0.8} position={[-0.42, -1.32, 0.16]} />
      <Knob size={0.15} position={[-1.12, -1.32, 0.14]} />
      <Chip x={-1.52} y={-1.32} width={0.18} height={0.3} />

      {/* Handle and feet */}
      <RoundedBox args={[1.5, 0.12, 0.34]} radius={0.05} position={[0, HEIGHT / 2 + 0.1, SHELL_Z]}>
        <meshPhysicalMaterial color={BLACK} roughness={0.25} clearcoat={1} />
      </RoundedBox>
      {[-1.25, 1.25].map((x) => (
        <RoundedBox key={x} args={[0.6, 0.16, 0.8]} radius={0.05} position={[x, -HEIGHT / 2 - 0.11, SHELL_Z]}>
          <meshPhysicalMaterial color={BLACK} roughness={0.35} clearcoat={0.6} />
        </RoundedBox>
      ))}
      {[-1.68, 1.68].flatMap((x) =>
        [-1.68, 1.68].map((y) => (
          <mesh key={`${x},${y}`} position={[x, y, 0.06]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.05, 0.05, 0.08, 6]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.25} />
          </mesh>
        )),
      )}
    </group>
  );
}
