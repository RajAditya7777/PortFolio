import { createSnake } from "@/components/canvas/snake";
import { site } from "@/config/site";
import { colors } from "./colors";

const WIDTH = 1280;
const HEIGHT = 720;
const SCENE_SECONDS = 2.4;

const CODE = [
  "const reel = {",
  '  title: "showreel",',
  '  status: "on its way",',
  "  frames: Infinity,",
  "};",
  "",
  "await publish(reel);",
];

type Scene = (ctx: CanvasRenderingContext2D, time: number, progress: number) => void;

const fill = (ctx: CanvasRenderingContext2D, color: string) => {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
};

const headline: Scene = (ctx, _time, progress) => {
  // Dark, so the page's pale edges stay visible as they slide over it.
  fill(ctx, colors.ink);
  ctx.fillStyle = colors.bone;
  ctx.font = "700 215px Inter, Helvetica, Arial, sans-serif";
  ctx.letterSpacing = "-14px";
  ctx.fillText("Your reel", 190 - progress * 40, 330);
  ctx.fillStyle = colors.vermilion;
  ctx.fillText("goes here", 130 + progress * 40, 590);
  ctx.letterSpacing = "0px";
};

const code: Scene = (ctx, _time, progress) => {
  fill(ctx, colors.ink);
  ctx.font = "600 54px ui-monospace, Menlo, monospace";
  let remaining = Math.floor(progress * 1.25 * CODE.join("").length);
  CODE.forEach((line, index) => {
    const visible = line.slice(0, Math.max(remaining, 0));
    if (remaining > 0 && remaining <= line.length) {
      ctx.fillStyle = colors.vermilion;
      ctx.fillRect(190 + ctx.measureText(visible).width + 6, 126 + index * 78, 28, 58);
    }
    ctx.fillStyle = colors.bone;
    ctx.fillText(visible, 190, 172 + index * 78);
    remaining -= line.length;
  });
};

const orbits: Scene = (ctx, time) => {
  fill(ctx, colors.ink);
  for (let ring = 7; ring > 0; ring--) {
    const angle = time * (1.6 - ring * 0.16) + ring;
    ctx.beginPath();
    ctx.arc(WIDTH / 2 + Math.cos(angle) * ring * 16, HEIGHT / 2 + Math.sin(angle) * ring * 11, ring * 62, 0, 7);
    ctx.fillStyle = [colors.vermilion, colors.ink, colors.bone][ring % 3];
    ctx.fill();
  }
};

function createPlaceholder() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  const snake = createSnake();
  let lastStep = 0;

  const game: Scene = (context, time) => {
    if (time - lastStep > 0.07) {
      lastStep = time;
      snake.step();
    }
    fill(context, colors.ink);
    context.drawImage(snake.canvas, 160, 0, 960, 720);
  };
  const scenes = [headline, game, code, orbits];

  return {
    element: canvas as HTMLCanvasElement | HTMLVideoElement,
    update(time: number) {
      const position = time / SCENE_SECONDS;
      scenes[Math.floor(position) % scenes.length](ctx, time, position % 1);
    },
  };
}

function createVideo(src: string) {
  const video = document.createElement("video");
  Object.assign(video, { src, muted: true, loop: true, playsInline: true, preload: "auto" });
  void video.play().catch(() => undefined);
  return { element: video as HTMLCanvasElement | HTMLVideoElement, update: () => undefined };
}

let reel: { element: HTMLCanvasElement | HTMLVideoElement; update: (time: number) => void } | null = null;
let lastUpdate = -1;

/** One shared source, so the console screen and the full-size section always play in sync. */
export function getReel() {
  reel ??= site.showreel.src ? createVideo(site.showreel.src) : createPlaceholder();
  const { element, update } = reel;
  return {
    element,
    size() {
      return element instanceof HTMLVideoElement
        ? { width: element.videoWidth || WIDTH, height: element.videoHeight || HEIGHT }
        : { width: WIDTH, height: HEIGHT };
    },
    /** Advances the reel at most once per frame. Returns false until there is a picture. */
    update() {
      const time = performance.now() / 1000;
      if (time - lastUpdate > 0.008) {
        lastUpdate = time;
        update(time);
      }
      return !(element instanceof HTMLVideoElement) || element.readyState >= 2;
    },
  };
}
