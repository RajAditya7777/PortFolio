import { createSnake } from "@/components/canvas/snake";
import { site } from "@/config/site";
import { colors } from "./colors";
import { getReel } from "./reel";

export type Program = "game" | "terminal" | "website";

/** Seconds before a program repeats. Longer than a device stays, so it always ends finished. */
const LOOP = 14;

type Drawing = { canvas: HTMLCanvasElement; draw: (time: number) => void };

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d")! };
}

function createGame(): Drawing {
  const snake = createSnake();
  let lastStep = 0;
  return {
    canvas: snake.canvas,
    draw(time) {
      if (time > lastStep && time - lastStep < 0.09) return;
      lastStep = time;
      snake.step();
    },
  };
}

/** Each line: when it starts, its text, and whether it is typed or printed at once. */
const SESSION = [
  { at: 0.3, text: "const site = create({", typed: true },
  { at: 1.3, text: "  fast: true,", typed: true },
  { at: 1.95, text: "  smooth: true,", typed: true },
  { at: 2.65, text: "});", typed: true },
  { at: 3.3, text: "$ npm run ship", typed: true },
  { at: 4.8, text: "✓ build passed", typed: false },
  { at: 5.6, text: "✓ deployed", typed: false },
] as const;
const TYPING_SPEED = 24;

function createTerminal(): Drawing {
  const { canvas, ctx } = createCanvas(1112, 512);
  return {
    canvas,
    draw(elapsed) {
      const time = elapsed % LOOP;
      ctx.fillStyle = colors.ink;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = "600 46px ui-monospace, Menlo, monospace";

      let cursor = { x: 56, y: 82 };
      SESSION.forEach(({ at, text, typed }, index) => {
        if (time < at) return;
        const visible = typed ? text.slice(0, Math.ceil((time - at) * TYPING_SPEED)) : text;
        const y = 82 + index * 62;
        ctx.fillStyle = typed ? colors.bone : colors.vermilion;
        ctx.fillText(visible, 56, y);
        cursor = { x: 56 + ctx.measureText(visible).width + 8, y };
      });

      // The build's progress bar, between the command and its result.
      const progress = Math.min(Math.max((time - 3.95) / 0.8, 0), 1);
      if (progress > 0 && progress < 1) {
        ctx.fillStyle = "#34332f";
        ctx.fillRect(56, 362, 700, 30);
        ctx.fillStyle = colors.vermilion;
        ctx.fillRect(56, 362, 700 * progress, 30);
      } else if (time % 0.9 < 0.55 || time < 3.9) {
        ctx.fillStyle = colors.vermilion;
        ctx.fillRect(cursor.x, cursor.y - 40, 24, 50);
      }
    },
  };
}

/** The page being built: each block is sketched as an outline, then filled in. */
const BLOCKS = [
  { at: 0.3, x: 40, y: 92, width: 90, height: 34, color: colors.ink },
  { at: 0.5, x: 560, y: 92, width: 90, height: 34, color: "#b9b6ae" },
  { at: 0.65, x: 670, y: 92, width: 90, height: 34, color: colors.vermilion },
  { at: 2.5, x: 40, y: 330, width: 170, height: 52, color: colors.vermilion },
  { at: 2.9, x: 470, y: 160, width: 290, height: 222, color: colors.ink },
  { at: 3.8, x: 40, y: 412, width: 226, height: 156, color: "#c9c6be" },
  { at: 4.1, x: 287, y: 412, width: 226, height: 156, color: colors.vermilion },
  { at: 4.4, x: 534, y: 412, width: 226, height: 156, color: colors.ink },
];
const HEADLINE = ["Hello,", "world."];

function createWebsite(): Drawing {
  const { canvas, ctx } = createCanvas(800, 592);
  const ease = (value: number) => 1 - (1 - Math.min(Math.max(value, 0), 1)) ** 4;

  return {
    canvas,
    draw(elapsed) {
      const time = elapsed % LOOP;
      ctx.fillStyle = colors.bone;
      ctx.fillRect(0, 0, 800, 592);

      for (const { at, x, y, width, height, color } of BLOCKS) {
        const sketched = ease((time - at) / 0.35);
        const filled = ease((time - at - 0.3) / 0.45);
        if (sketched === 0) continue;
        ctx.strokeStyle = colors.vermilion;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width * sketched, height * sketched);
        ctx.fillStyle = color;
        ctx.fillRect(x, y + height * (1 - filled), width, height * filled);
      }

      ctx.fillStyle = colors.ink;
      ctx.font = "700 104px Inter, Helvetica, Arial, sans-serif";
      ctx.letterSpacing = "-6px";
      let letters = Math.floor((time - 1.2) * 11);
      HEADLINE.forEach((line, index) => {
        if (letters > 0) ctx.fillText(line.slice(0, letters), 36, 226 + index * 86);
        letters -= line.length;
      });
      ctx.letterSpacing = "0px";

      // The picture block gets a sun once it lands.
      const sun = ease((time - 3.5) / 0.6);
      if (sun > 0) {
        ctx.fillStyle = colors.vermilion;
        ctx.beginPath();
        ctx.arc(615, 271, 70 * sun + Math.sin(time * 3) * 3 * sun, 0, Math.PI * 2);
        ctx.fill();
      }

      // Browser bar
      ctx.fillStyle = colors.ink;
      ctx.fillRect(0, 0, 800, 60);
      [colors.vermilion, "#8f8d86", colors.bone].forEach((color, index) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(46 + index * 34, 30, 10, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = colors.bone;
      ctx.font = "600 24px ui-monospace, Menlo, monospace";
      ctx.fillText("localhost:3000", 300, 38);
    },
  };
}

const PROGRAMS: Record<Program, () => Drawing> = {
  game: createGame,
  terminal: createTerminal,
  website: createWebsite,
};

/** What a device shows: its own program, or the showreel on every device once there is one. */
export function getScreen(program: Program) {
  if (site.showreel.src) return getReel();

  const { canvas, draw } = PROGRAMS[program]();
  let startedAt = 0;
  let lastDraw = -Infinity;
  return {
    element: canvas as HTMLCanvasElement | HTMLVideoElement,
    size: () => ({ width: canvas.width, height: canvas.height }),
    update() {
      const now = performance.now() / 1000;
      // A device that was off stage starts its program again.
      if (now - lastDraw > 2) startedAt = now;
      lastDraw = now;
      draw(now - startedAt);
      return true;
    },
  };
}
