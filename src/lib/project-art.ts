import { colors } from "./colors";

/** Moving placeholder artwork, used wherever a project has no image yet. */
export const ART_WIDTH = 1200;
export const ART_HEIGHT = 800;

const { bone, ink, vermilion } = colors;
const WHITE = "#ffffff";
const COAL = "#1d1d1a";

type Draw = (ctx: CanvasRenderingContext2D, time: number) => void;

const W = ART_WIDTH;
const H = ART_HEIGHT;

function fill(ctx: CanvasRenderingContext2D, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(radius, 0), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

const orbits: Draw = (ctx, time) => {
  fill(ctx, vermilion);
  const x = W * 0.62;
  const y = H * 0.56;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  for (let ring = 1; ring < 10; ring++) {
    ctx.beginPath();
    ctx.arc(x, y, ring * 82, 0, Math.PI * 2);
    ctx.stroke();
  }
  disc(ctx, x, y, 58, ink);
  for (let ring = 1; ring < 10; ring++) {
    const angle = time * (0.9 / ring + 0.1) * (ring % 2 ? 1 : -1) + ring * 2.1;
    disc(ctx, x + Math.cos(angle) * ring * 82, y + Math.sin(angle) * ring * 82, 14 + (ring % 3) * 11, ring % 4 === 2 ? bone : ink);
  }
};

const ridges: Draw = (ctx, time) => {
  fill(ctx, COAL);
  ctx.lineWidth = 4;
  for (let row = 0; row < 27; row++) {
    const base = 170 + row * 25;
    ctx.beginPath();
    for (let x = 110; x <= W - 110; x += 10) {
      const u = (x - W / 2) / 260;
      const swell = Math.exp(-u * u);
      const noise =
        Math.sin(x * 0.021 + row * 1.7 + time * 0.8) + Math.sin(x * 0.047 - row * 2.3 - time * 1.1) * 0.6 + Math.sin(x * 0.011 + row + time * 0.4);
      const y = base - swell * Math.abs(noise) * 52;
      if (x === 110) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    // Filled below, so nearer rows hide the ones behind.
    ctx.fillStyle = COAL;
    ctx.fill();
    ctx.strokeStyle = row === 15 ? vermilion : bone;
    ctx.stroke();
  }
};

const halftone: Draw = (ctx, time) => {
  fill(ctx, WHITE);
  const light = { x: Math.cos(time * 0.5) * 0.7, y: -0.45, z: 0.65 };
  const step = 26;
  for (let row = 0; row < H / step; row++) {
    for (let column = 0; column < W / step + 1; column++) {
      const x = column * step + (row % 2) * (step / 2);
      const y = row * step + step / 2;
      const nx = (x - W * 0.5) / 330;
      const ny = (y - H * 0.5) / 330;
      const depth = 1 - nx * nx - ny * ny;
      if (depth > 0) {
        const lit = nx * light.x + ny * light.y + Math.sqrt(depth) * light.z;
        disc(ctx, x, y, step * (0.66 - Math.max(lit, 0) * 0.6), ink);
      } else {
        disc(ctx, x, y, 3, vermilion);
      }
    }
  }
};

const tiles: Draw = (ctx, time) => {
  const size = 200;
  const palette = [vermilion, ink, bone, WHITE];
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 6; column++) {
      const seed = (row * 7 + column * 5) % 11;
      const beat = time * 0.45 + seed * 0.37;
      const turn = Math.floor(beat) + Math.min((beat % 1) * 2.4, 1) ** 3;
      ctx.save();
      ctx.translate((column + 0.5) * size, (row + 0.5) * size);
      ctx.beginPath();
      ctx.rect(-size / 2, -size / 2, size + 1, size + 1);
      ctx.clip();
      ctx.fillStyle = palette[seed % 4];
      ctx.fillRect(-size, -size, size * 2, size * 2);
      ctx.rotate(((turn + seed) * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(-size / 2, -size / 2);
      ctx.arc(-size / 2, -size / 2, size, 0, Math.PI / 2);
      ctx.fillStyle = palette[(seed + 1 + (seed % 2)) % 4];
      ctx.fill();
      ctx.restore();
    }
  }
};

const columns: Draw = (ctx, time) => {
  fill(ctx, WHITE);
  const count = 17;
  const width = (W - 160) / count;
  for (let index = 0; index < count; index++) {
    const wave = Math.sin(index * 0.55 + time * 0.9) * 0.5 + Math.sin(index * 0.23 - time * 0.6) * 0.35;
    const height = 130 + (wave * 0.5 + 0.5) * 460;
    ctx.beginPath();
    ctx.roundRect(80 + index * width + 7, H - 90 - height, width - 14, height, (width - 14) / 2);
    ctx.fillStyle = index === 11 ? vermilion : ink;
    ctx.fill();
  }
};

const bulge: Draw = (ctx, time) => {
  fill(ctx, bone);
  const cell = 80;
  const cx = W / 2 + Math.cos(time * 0.55) * 230;
  const cy = H / 2 + Math.sin(time * 0.75) * 110;
  const warp = (x: number, y: number): [number, number] => {
    const dx = x - cx;
    const dy = y - cy;
    const pull = 1 + 1.05 * Math.exp(-(dx * dx + dy * dy) / 52000);
    return [cx + dx * pull, cy + dy * pull];
  };
  for (let row = -2; row < H / cell + 2; row++) {
    for (let column = -2; column < W / cell + 2; column++) {
      if ((row + column) % 2) continue;
      const x = column * cell;
      const y = row * cell;
      ctx.beginPath();
      // Split edges, so squares curve instead of staying straight-sided.
      for (let side = 0; side < 4; side++) {
        for (let part = 0; part < 4; part++) {
          const along = (part / 4) * cell;
          const [px, py] = warp(
            x + [along, cell, cell - along, 0][side],
            y + [0, along, cell, cell - along][side],
          );
          if (side + part === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  disc(ctx, cx, cy, 62, vermilion);
};

const COVERS: Draw[] = [orbits, ridges, halftone, tiles, columns, bulge];

export function drawCover(ctx: CanvasRenderingContext2D, project: number, time: number) {
  ctx.save();
  COVERS[project % COVERS.length](ctx, time);
  ctx.restore();
}

/** The cover artwork, clipped into a rounded box inside a mock screen. */
function inset(ctx: CanvasRenderingContext2D, project: number, x: number, y: number, width: number, height: number, radius: number) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.clip();
  const scale = Math.max(width / W, height / H);
  ctx.translate(x + (width - W * scale) / 2, y + (height - H * scale) / 2);
  ctx.scale(scale, scale);
  drawCover(ctx, project, 3 + project);
  ctx.restore();
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, color: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

type Screen = (ctx: CanvasRenderingContext2D, project: number) => void;

const browser: Screen = (ctx, project) => {
  fill(ctx, project % 2 ? vermilion : ink);
  panel(ctx, 110, 90, 980, 760, 22, WHITE);
  [0, 1, 2].forEach((dot) => disc(ctx, 146 + dot * 26, 122, 8, dot ? "#d5d3ce" : vermilion));
  bar(ctx, 430, 109, 340, 26, "#eceae6");
  inset(ctx, project, 134, 156, 932, 400, 12);
  bar(ctx, 134, 596, 520, 44, ink);
  bar(ctx, 134, 658, 380, 44, ink);
  [0, 1, 2].forEach((row) => bar(ctx, 730, 602 + row * 34, 336 - row * 60, 14, "#c9c6c0"));
};

const phones: Screen = (ctx, project) => {
  fill(ctx, "#cbc8c1");
  [-1, 1, 0].forEach((side) => {
    ctx.save();
    ctx.translate(W / 2 + side * 300, H / 2 + Math.abs(side) * 70 + 20);
    ctx.rotate(side * 0.13);
    panel(ctx, -146, -312, 292, 624, 48, ink);
    if (side === 0) inset(ctx, project, -132, -298, 264, 596, 36);
    else {
      panel(ctx, -132, -298, 264, 596, 36, side > 0 ? vermilion : WHITE);
      inset(ctx, project, -112, -234, 224, 190, 20);
      const color = ink;
      bar(ctx, -112, -14, 190, 24, color);
      bar(ctx, -112, 24, 130, 24, color);
      [0, 1, 2].forEach((row) => panel(ctx, -112, 80 + row * 64, 224, 50, 16, side > 0 ? "#e5401a" : "#eceae6"));
    }
    bar(ctx, -36, -286, 72, 18, ink);
    ctx.restore();
  });
};

const dashboard: Screen = (ctx, project) => {
  fill(ctx, WHITE);
  panel(ctx, 0, 0, 230, H, 0, ink);
  disc(ctx, 58, 62, 18, vermilion);
  [0, 1, 2, 3, 4].forEach((row) => bar(ctx, 40, 140 + row * 48, 110 + ((row * 37) % 50), 14, row === 1 ? bone : "#4a4945"));
  bar(ctx, 280, 52, 260, 32, ink);
  [0, 1, 2].forEach((card) => {
    const x = 280 + card * 296;
    panel(ctx, x, 126, 272, 150, 20, card === 0 ? vermilion : "#f1efeb");
    bar(ctx, x + 26, 158, 90, 12, card === 0 ? ink : "#b5b2ab");
    bar(ctx, x + 26, 206, 140, 34, ink);
  });
  panel(ctx, 280, 304, 568, 446, 20, "#f1efeb");
  ctx.beginPath();
  for (let x = 0; x <= 500; x += 5) {
    const y = 590 - x * 0.32 - Math.sin(x * 0.024 + project) * 46 - Math.sin(x * 0.061) * 16;
    if (x === 0) ctx.moveTo(314, y);
    else ctx.lineTo(314 + x, y);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  ctx.stroke();
  inset(ctx, project, 872, 304, 272, 446, 20);
};

const detail: Screen = (ctx, project) => {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.16);
  ctx.scale(2.1, 2.1);
  ctx.translate(-W * 0.58, -H * 0.5);
  drawCover(ctx, project, 11 + project);
  ctx.restore();
};

const SCREENS: Screen[] = [browser, dashboard, phones, detail];

export function drawScreen(ctx: CanvasRenderingContext2D, project: number, image: number) {
  ctx.save();
  SCREENS[image % SCREENS.length](ctx, project);
  ctx.restore();
}

export function createArtCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = ART_WIDTH;
  canvas.height = ART_HEIGHT;
  return canvas;
}

/** Shared clock, so the gallery and the project page show the same moment. */
export const artTime = () => performance.now() / 1000;
