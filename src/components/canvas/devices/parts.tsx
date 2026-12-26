"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { site } from "@/config/site";
import { colors } from "@/lib/colors";
import { getScreen, type Program } from "@/lib/screens";

/** Pieces shared by every device, so all three look like one family. */

export const GOLD = "#c49a45";
export const BLACK = "#131311";

type RoundedSize = [width: number, height: number, radius: number];

function roundedRect<T extends THREE.Path>(shape: T, [width, height, radius]: RoundedSize) {
  const x = width / 2;
  const y = height / 2;
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  return shape;
}

/** A frame with a rounded opening, used for shell walls and screen bezels. */
export function createFrame(outer: RoundedSize, inner: RoundedSize, depth: number, bevel: number) {
  const shape = roundedRect(new THREE.Shape(), outer);
  shape.holes.push(roundedRect(new THREE.Path(), inner));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 14,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/** Deterministic noise, so the board looks the same on every visit. */
const noise = (seed: number) => Math.abs(Math.sin(seed * 127.1) * 43758.5453) % 1;

/** A circuit board 1024 pixels wide, with parts from `from` pixels down. */
export function createBoardTexture(height: number, from: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#262522";
  ctx.fillRect(0, 0, 1024, height);

  const area = height - from;
  ctx.lineWidth = 3;
  for (let i = 0; i < area / 8; i++) {
    const x = noise(i) * 1024;
    const y = from + noise(i + 200) * area;
    const run = 30 + noise(i + 400) * 130;
    const side = i % 2 ? 1 : -1;
    ctx.strokeStyle = i % 5 ? "#383631" : "#4a463b";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + run);
    ctx.lineTo(x + side * 24, y + run + 24);
    ctx.lineTo(x + side * (24 + run), y + run + 24);
    ctx.stroke();
  }
  // Surface-mount parts: gold pads, some with a dark body between them.
  for (let i = 0; i < area / 10; i++) {
    const x = 60 + noise(i + 600) * 900;
    const y = from + 20 + noise(i + 800) * (area - 70);
    const size = 12 + noise(i + 900) * 16;
    ctx.fillStyle = i % 25 === 0 ? colors.vermilion : GOLD;
    ctx.fillRect(x, y, size, size * 1.5);
    ctx.fillRect(x + size * 1.9, y, size, size * 1.5);
    if (i % 2) {
      ctx.fillStyle = "#171614";
      ctx.fillRect(x + size * 0.8, y + 2, size * 1.3, size * 1.5 - 4);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A black package with rows of gold legs down two sides. */
export function Chip({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  const legs = Math.round(height / 0.075);
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[width, height, 0.09]} radius={0.014} position-z={0.07}>
        <meshStandardMaterial color={BLACK} roughness={0.38} />
      </RoundedBox>
      {Array.from({ length: legs }, (_, i) =>
        [-1, 1].map((side) => (
          <mesh key={`${i}${side}`} position={[side * (width / 2 + 0.028), (i - (legs - 1) / 2) * 0.072, 0.035]}>
            <boxGeometry args={[0.06, 0.034, 0.03]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.28} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** Clear shell: a glassy wall held between two dark, polished rims. */
export function Shell({ width, height, depth = 0.42 }: { width: number; height: number; depth?: number }) {
  const [wall, outerRim, innerRim] = useMemo(
    () => [
      createFrame([width, height, 0.24], [width - 0.17, height - 0.17, 0.17], depth, 0.05),
      createFrame([width + 0.09, height + 0.09, 0.28], [width + 0.03, height + 0.03, 0.25], depth - 0.12, 0.012),
      createFrame([width - 0.13, height - 0.13, 0.18], [width - 0.2, height - 0.2, 0.15], depth + 0.04, 0.012),
    ],
    [width, height, depth],
  );
  useEffect(
    () => () => [wall, outerRim, innerRim].forEach((geometry) => geometry.dispose()),
    [wall, outerRim, innerRim],
  );

  return (
    <>
      <mesh geometry={wall}>
        <meshPhysicalMaterial
          color="#e9dcc6"
          transparent
          opacity={0.22}
          roughness={0.03}
          metalness={0.2}
          clearcoat={1}
          envMapIntensity={3}
          depthWrite={false}
        />
      </mesh>
      {[outerRim, innerRim].map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <meshPhysicalMaterial color="#120f0c" roughness={0.12} metalness={0.4} clearcoat={1} envMapIntensity={2} />
        </mesh>
      ))}
    </>
  );
}

/** A ridged vermilion dial facing the viewer. */
export function Knob({ size = 0.2, ...props }: ThreeElements["group"] & { size?: number }) {
  return (
    <group {...props}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[size * 1.3, size * 1.35, 0.06, 40]} />
        <meshPhysicalMaterial color="#c9c7c1" roughness={0.3} clearcoat={0.8} />
      </mesh>
      <mesh position-z={0.12} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[size * 0.92, size, 0.2, 18]} />
        <meshPhysicalMaterial color={colors.vermilion} roughness={0.35} clearcoat={0.6} flatShading />
      </mesh>
      <mesh position={[size * 0.35, size * 0.35, 0.225]} rotation-z={Math.PI / 4}>
        <boxGeometry args={[size * 0.7, 0.035, 0.02]} />
        <meshStandardMaterial color="#f6f5f1" roughness={0.4} />
      </mesh>
    </group>
  );
}

/** The maker's plate: the site owner's name on black. */
export function NamePlate({ width, ...props }: ThreeElements["group"] & { width: number }) {
  const label = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 112;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = BLACK;
    ctx.fillRect(0, 0, 512, 112);
    ctx.textBaseline = "middle";
    ctx.letterSpacing = "-3px";
    ctx.fillStyle = colors.bone;
    ctx.font = "700 66px Inter, Helvetica, Arial, sans-serif";
    ctx.fillText(site.firstName, 106, 58);
    const end = 112 + ctx.measureText(site.firstName).width;
    ctx.fillStyle = colors.vermilion;
    ctx.font = "italic 700 66px Inter, Helvetica, Arial, sans-serif";
    ctx.fillText(site.lastName, end, 58);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, []);
  useEffect(() => () => label.dispose(), [label]);
  const height = (width * 112) / 512;

  return (
    <group {...props}>
      <RoundedBox args={[width + 0.08, height + 0.05, 0.08]} radius={0.03}>
        <meshPhysicalMaterial color={BLACK} roughness={0.35} clearcoat={0.6} />
      </RoundedBox>
      <mesh position-z={0.042}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={label} toneMapped={false} />
      </mesh>
    </group>
  );
}

type ScreenProps = {
  program: Program;
  width: number;
  height: number;
  /** How far the middle of the glass bulges forward, for picture tubes. */
  bulge?: number;
  position: [number, number, number];
};

const isShown = (object: THREE.Object3D | null): boolean => !object || (object.visible && isShown(object.parent));

/** A lit display running one of the programs, cropped to fill its shape. */
export function Screen({ program, width, height, bulge = 0, position }: ScreenProps) {
  const mesh = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(null);
  const source = useMemo(() => getScreen(program), [program]);
  const texture = useMemo(() => {
    const map = new THREE.CanvasTexture(source.element);
    map.colorSpace = THREE.SRGBColorSpace;
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    return map;
  }, [source]);
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(width, height, bulge ? 24 : 1, bulge ? 18 : 1);
    const points = plane.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const x = (points.getX(i) / width) * 2;
      const y = (points.getY(i) / height) * 2;
      points.setZ(i, bulge * (1 - x * x) * (1 - y * y));
    }
    return plane;
  }, [width, height, bulge]);

  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    const map = mesh.current?.material.map;
    if (!map || !isShown(mesh.current) || !source.update()) return;
    const picture = source.size();
    const fit = width / height / (picture.width / picture.height);
    map.repeat.set(Math.min(fit, 1), Math.min(1 / fit, 1));
    map.offset.set((1 - map.repeat.x) / 2, (1 - map.repeat.y) / 2);
    map.needsUpdate = true;
  });

  return (
    <mesh ref={mesh} geometry={geometry} position={position}>
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}
