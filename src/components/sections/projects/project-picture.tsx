"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { useInView } from "@/hooks/use-in-view";
import { gsap } from "@/lib/gsap";
import { ART_HEIGHT, ART_WIDTH, artTime, drawCover, drawScreen } from "@/lib/project-art";

type ProjectPictureProps = {
  picture: { src: string | null; alt: string };
  /** Position of the project in the list, which picks its placeholder artwork. */
  project: number;
  /** Position of the screenshot, or "cover" for the moving cover artwork. */
  image: number | "cover";
};

function Placeholder({ alt, project, image }: { alt: string } & Pick<ProjectPictureProps, "project" | "image">) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const inView = useInView(canvas);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !inView) return;
    if (image !== "cover") {
      drawScreen(ctx, project, image);
      return;
    }
    const draw = () => drawCover(ctx, project, artTime());
    draw();
    gsap.ticker.add(draw);
    return () => gsap.ticker.remove(draw);
  }, [inView, project, image]);

  return <canvas ref={canvas} width={ART_WIDTH} height={ART_HEIGHT} role="img" aria-label={alt} className="size-full object-cover" />;
}

/** Fills its parent with an image, a silent looping video, or placeholder artwork. */
export function ProjectPicture({ picture: { src, alt }, project, image }: ProjectPictureProps) {
  if (!src) return <Placeholder alt={alt} project={project} image={image} />;
  if (/\.(mp4|webm)$/i.test(src)) {
    return <video src={src} aria-label={alt} autoPlay muted loop playsInline className="size-full object-cover" />;
  }
  return <Image src={src} alt={alt} fill sizes="(min-width: 640px) 50vw, 90vw" className="object-cover" />;
}
