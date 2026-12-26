"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { colors } from "@/lib/colors";
import { BLACK, Chip, createBoardTexture, createFrame, GOLD, Knob, NamePlate, Screen, Shell } from "./parts";

const WIDTH = 4.7;
const HEIGHT = 3;
const PITCH = 0.345;

/** Keyboard centres. The bottom row leaves room for the space bar. */
const KEYS = [0, 1, 2].flatMap((row) =>
  Array.from({ length: 12 }, (_, column) => ({
    x: (column - 5.5) * PITCH + (row - 1) * 0.03,
    y: -0.38 - row * 0.27,
  })),
).concat([-5.5, -4.5, -3.5, 3.5, 4.5, 5.5].map((column) => ({ x: column * PITCH, y: -1.19 })));

const ACCENTS = new Set([23, 36]);

function Keyboard() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const key = useMemo(() => new RoundedBoxGeometry(0.285, 0.21, 0.13, 3, 0.045), []);
  useEffect(() => () => key.dispose(), [key]);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    KEYS.forEach(({ x, y }, index) => {
      mesh.current!.setMatrixAt(index, matrix.makeTranslation(x, y, 0.24));
      mesh.current!.setColorAt(index, color.set(ACCENTS.has(index) ? colors.vermilion : "#f1efe9"));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, []);

  return (
    <>
      <RoundedBox args={[4.28, 1.16, 0.08]} radius={0.04} position={[0, -0.785, 0.14]}>
        <meshPhysicalMaterial color="#1c1b18" roughness={0.4} clearcoat={0.5} transparent opacity={0.86} />
      </RoundedBox>
      <instancedMesh ref={mesh} args={[key, undefined, KEYS.length]}>
        <meshPhysicalMaterial roughness={0.3} clearcoat={0.7} />
      </instancedMesh>
      <RoundedBox args={[PITCH * 6 - 0.06, 0.21, 0.13]} radius={0.045} position={[0, -1.19, 0.24]}>
        <meshPhysicalMaterial color="#8f8d86" roughness={0.35} clearcoat={0.6} />
      </RoundedBox>
    </>
  );
}

/** A hacker's pocket computer: wide, with a real keyboard, a dial and an antenna. */
export function PocketTerminal() {
  const board = useMemo(() => createBoardTexture(640, 0), []);
  const bezel = useMemo(() => createFrame([3, 1.5, 0.09], [2.74, 1.24, 0.05], 0.12, 0.03), []);
  useEffect(() => () => [board, bezel].forEach((resource) => resource.dispose()), [board, bezel]);

  return (
    <group>
      <mesh position-z={0.012}>
        <planeGeometry args={[WIDTH - 0.24, HEIGHT - 0.24]} />
        <meshStandardMaterial map={board} roughness={0.45} metalness={0.35} />
      </mesh>
      <RoundedBox args={[WIDTH - 0.22, HEIGHT - 0.22, 0.08]} radius={0.035} position-z={-0.035}>
        <meshStandardMaterial color="#2a2926" roughness={0.6} />
      </RoundedBox>
      <Shell width={WIDTH} height={HEIGHT} />

      <mesh geometry={bezel} position={[-0.64, 0.6, 0.2]}>
        <meshPhysicalMaterial color="#f4f3ef" roughness={0.2} metalness={0.25} clearcoat={1} />
      </mesh>
      <Screen program="terminal" width={2.78} height={1.28} position={[-0.64, 0.6, 0.2]} />

      {/* Control column */}
      <Knob size={0.23} position={[1.3, 0.92, 0.16]} />
      <Chip x={1.92} y={0.94} width={0.34} height={0.42} />
      {[1.18, 1.5].map((x, index) => (
        <group key={x} position={[x, 0.36, 0.16]}>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.1, 0.11, 0.06, 28]} />
            <meshStandardMaterial color="#d6d2c8" metalness={1} roughness={0.2} />
          </mesh>
          <mesh position={[0, index ? -0.05 : 0.05, 0.13]} rotation-x={index ? 1.95 : 1.2}>
            <capsuleGeometry args={[0.035, 0.18, 6, 16]} />
            <meshStandardMaterial color="#efece4" metalness={1} roughness={0.15} />
          </mesh>
        </group>
      ))}
      {[0, 1, 2, 3].map((row) => (
        <RoundedBox key={row} args={[0.4, 0.035, 0.03]} radius={0.012} position={[1.94, 0.5 - row * 0.085, 0.16]}>
          <meshStandardMaterial color={GOLD} metalness={1} roughness={0.3} />
        </RoundedBox>
      ))}
      <NamePlate width={0.86} position={[1.62, 0.03, 0.2]} />

      <Keyboard />

      {/* Antenna */}
      <group position={[1.9, HEIGHT / 2 + 0.02, -0.02]} rotation-z={-0.2}>
        <mesh position-y={0.08}>
          <cylinderGeometry args={[0.1, 0.12, 0.2, 28]} />
          <meshPhysicalMaterial color={BLACK} roughness={0.3} clearcoat={0.8} />
        </mesh>
        <mesh position-y={0.72}>
          <cylinderGeometry args={[0.03, 0.06, 1.12, 24]} />
          <meshPhysicalMaterial color={BLACK} roughness={0.25} clearcoat={1} />
        </mesh>
        <mesh position-y={1.3}>
          <sphereGeometry args={[0.065, 24, 16]} />
          <meshPhysicalMaterial color={colors.vermilion} roughness={0.3} clearcoat={0.8} />
        </mesh>
      </group>
      {/* Shoulder buttons */}
      {[-1.75, -1.2].map((x) => (
        <RoundedBox key={x} args={[0.42, 0.14, 0.3]} radius={0.05} position={[x, HEIGHT / 2 + 0.07, 0]}>
          <meshPhysicalMaterial color="#f3efe6" transparent opacity={0.7} roughness={0.08} clearcoat={1} />
        </RoundedBox>
      ))}
    </group>
  );
}
