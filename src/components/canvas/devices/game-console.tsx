"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { Chip, createBoardTexture, createFrame, GOLD, Screen, Shell } from "./parts";

const SILVER = "#e2e1dd";
const WIDTH = 2.9;
const HEIGHT = 4;

/** Black packages on the board: [x, y, width, height]. */
const CHIPS = [
  [-0.72, -0.28, 0.46, 0.3],
  [-0.42, -1.0, 0.22, 0.32],
  [-0.86, -1.42, 0.46, 0.46],
  [0.52, -1.16, 0.38, 0.42],
  [1.12, -0.98, 0.3, 0.16],
  [0.0, -0.24, 0.3, 0.26],
] as const;

const CAPACITORS = [
  [-0.1, -0.98],
  [-0.1, -1.34],
] as const;

/** A white pill holding two grey buttons. */
function ButtonPair({ x, y }: { x: number; y: number }) {
  return (
    <group position={[x, y, 0.24]} rotation-z={0.72}>
      <mesh rotation-z={Math.PI / 2} scale-z={0.34}>
        <capsuleGeometry args={[0.2, 0.44, 12, 32]} />
        <meshPhysicalMaterial color={SILVER} roughness={0.22} metalness={0.35} clearcoat={1} />
      </mesh>
      {[-0.22, 0.22].map((offset) => (
        <mesh key={offset} position={[offset, 0, 0.09]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.135, 0.145, 0.12, 40]} />
          <meshPhysicalMaterial color="#8f8d86" roughness={0.38} clearcoat={0.4} />
        </mesh>
      ))}
    </group>
  );
}

/** A clear-shell game console, 2.9 units wide and 4 tall. */
export function GameConsole() {
  const board = useMemo(() => createBoardTexture(1430, 700), []);
  const bezel = useMemo(() => createFrame([2.6, 1.86, 0.09], [2.26, 1.52, 0.05], 0.12, 0.03), []);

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
      {CHIPS.map(([x, y, width, height]) => (
        <Chip key={`${x},${y}`} x={x} y={y} width={width} height={height} />
      ))}
      {CAPACITORS.map(([x, y]) => (
        <mesh key={y} position={[x, y, 0.13]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.145, 0.145, 0.2, 36]} />
          <meshStandardMaterial color="#d6d2c8" metalness={1} roughness={0.2} />
        </mesh>
      ))}

      <Shell width={WIDTH} height={HEIGHT} />
      {[-0.95, -0.45, 0.05, 0.55].map((y) => (
        <RoundedBox key={y} args={[0.16, 0.4, 0.34]} radius={0.06} position={[WIDTH / 2 + 0.06, y - 0.5, 0]}>
          <meshPhysicalMaterial color="#f3efe6" transparent opacity={0.6} roughness={0.08} clearcoat={1} />
        </RoundedBox>
      ))}

      {/* Screen */}
      <mesh geometry={bezel} position={[0, 0.94, 0.2]}>
        <meshPhysicalMaterial color="#f4f3ef" roughness={0.2} metalness={0.25} clearcoat={1} />
      </mesh>
      <Screen program="game" width={2.3} height={1.56} position={[0, 0.94, 0.2]} />

      {/* D-pad, linked to the buttons by a frosted bridge */}
      <RoundedBox args={[1.7, 0.24, 0.05]} radius={0.02} position={[-0.05, -0.62, 0.15]}>
        <meshPhysicalMaterial color="#a5a39c" transparent opacity={0.55} roughness={0.35} />
      </RoundedBox>
      <mesh position={[-0.88, -0.66, 0.2]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.37, 0.39, 0.1, 56]} />
        <meshPhysicalMaterial color="#c9c7c1" roughness={0.3} clearcoat={0.8} />
      </mesh>
      {[0, Math.PI / 2].map((angle) => (
        <RoundedBox
          key={angle}
          args={[0.56, 0.2, 0.14]}
          radius={0.035}
          position={[-0.88, -0.66, 0.3]}
          rotation-z={angle}
        >
          <meshPhysicalMaterial color="#f6f5f1" roughness={0.25} clearcoat={0.8} />
        </RoundedBox>
      ))}
      {[-0.28, 0.12].map((x) => (
        <RoundedBox key={x} args={[0.26, 0.09, 0.08]} radius={0.035} position={[x, -0.62, 0.21]}>
          <meshPhysicalMaterial color="#e8e6e0" roughness={0.3} clearcoat={0.6} />
        </RoundedBox>
      ))}

      <ButtonPair x={0.72} y={-0.52} />
      <ButtonPair x={0.98} y={-0.84} />

      {[-1.24, 1.24].flatMap((x) =>
        [-1.78, -0.12].map((y) => (
          <mesh key={`${x},${y}`} position={[x, y, 0.06]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.05, 0.05, 0.08, 6]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.25} />
          </mesh>
        )),
      )}
    </group>
  );
}
