"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import * as THREE from "three";
import { colors } from "@/lib/colors";
import { hand } from "@/lib/hand";

const WIDTH = 384;
const HEIGHT = 256;
const ICON_SIZE = 168;
const SWAP_SECONDS = 0.45;

function drawLogo(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(WIDTH / 2 - 17 * 4.4, HEIGHT / 2 - 14 * 4.4);
  ctx.scale(4.4, 4.4);
  ctx.lineWidth = 6.5;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke(new Path2D("M4 24 12 4 20 24"));
  ctx.beginPath();
  ctx.arc(29, 23.2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawIcon(ctx: CanvasRenderingContext2D, icon: string | null) {
  if (!icon) return drawLogo(ctx);
  ctx.save();
  ctx.translate((WIDTH - ICON_SIZE) / 2, (HEIGHT - ICON_SIZE) / 2);
  ctx.scale(ICON_SIZE / 24, ICON_SIZE / 24);
  ctx.fill(new Path2D(icon));
  ctx.restore();
}

/** Icons push each other up and out of the display. */
function createDisplay() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  let previous: string | null = null;
  let current: string | null = null;
  let progress = 0.999;

  return {
    texture,
    update(icon: string | null, delta: number) {
      if (icon !== current) {
        previous = current;
        current = icon;
        progress = 0;
      }
      if (progress >= 1) return;
      progress = Math.min(progress + delta / SWAP_SECONDS, 1);
      const moved = 1 - (1 - progress) ** 4;
      ctx.fillStyle = "#080807";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = ctx.strokeStyle = colors.vermilion;
      ctx.save();
      ctx.translate(0, -moved * HEIGHT);
      if (progress < 1) drawIcon(ctx, previous);
      ctx.translate(0, HEIGHT);
      drawIcon(ctx, current);
      ctx.restore();
      texture.needsUpdate = true;
    },
  };
}

export function GloveDisplay() {
  const [display] = useState(createDisplay);
  useEffect(() => () => display.texture.dispose(), [display]);
  useFrame((_, delta) => display.update(hand.icon, delta));

  return (
    <mesh position={[0, -0.22, 0.383]}>
      <planeGeometry args={[0.75, 0.5]} />
      <meshBasicMaterial map={display.texture} toneMapped={false} />
    </mesh>
  );
}
