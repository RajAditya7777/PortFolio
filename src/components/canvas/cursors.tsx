"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { usePointer } from "@/hooks/use-pointer";
import { MOTION_REDUCED } from "@/lib/gsap";
import { introState } from "@/lib/intro-state";
import { CursorField } from "./cursor-field";

/** Three named cursors beside the devices. Drawn in the same pass, so they add no extra layer. */
export function Cursors() {
  const [still] = useState(() => window.matchMedia(MOTION_REDUCED).matches);
  const [field] = useState(() => new CursorField(still));
  const pointer = usePointer(!still);

  useEffect(() => () => field.dispose(), [field]);

  useFrame(({ size, viewport }, delta) => {
    field.update(Math.min(delta, 0.05), introState.revealed, { width: size.width, height: size.height, dpr: viewport.dpr }, pointer.current);
  });

  return <primitive object={field.group} />;
}
