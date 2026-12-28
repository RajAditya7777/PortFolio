import type { Project } from "@/config/projects";
import { colors, toRgb } from "./colors";
import { artTime, createArtCanvas, drawCover } from "./project-art";
import { bindFullscreenTriangle, createProgram, fitCanvas } from "./webgl";

/** A box on screen, in CSS pixels from the top left of the canvas. */
export type Box = { left: number; top: number; width: number; height: number };

export type GalleryState = {
  /** How much of the three opening dashes is drawn, 0 to 1. */
  draw: number;
  /** 0 shows dashes, 1 shows the gallery. */
  intro: number;
  /** Position along the row, 0 to 1. */
  progress: number;
  /** Scroll bend, from scrollState. */
  bend: number;
  /** 0 is the gallery, 1 is the open project page. */
  open: number;
  openIndex: number;
  hover: number;
  /** Where the page and its cover image sit once open. */
  sheet: Box;
  slot: Box;
};

const RADIUS = 16;
const SLOT_RADIUS = 10;
const DASH = { width: 52, height: 3, gap: 12 };
const COLUMNS = 48;
const ROWS = 10;
/** Vertical centre of the row, as a share of the height below the middle. */
const DROP = 0.065;
/** On phones the row sits higher, with the project's text under it, and bends less so pictures stay readable. */
const PHONE = { drop: -0.095, bow: 0.3, shade: 0.35 };
/** Placeholder artwork redraws at most this often. */
const ART_INTERVAL = 1 / 40;

const RIBBON = `
uniform vec3 uView;
uniform float uBend, uBow;

/** Depth of the ribbon at a horizontal position. */
float depthAt(float x) {
  float u = x / uView.x;
  return uView.z * uBow * (0.15 * cos(6.2832 * (u + 0.2) / 0.98) + uBend * 1.5 * sin(u * 4.0));
}
float twistAt(float x) {
  float u = x / uView.x;
  return uBow * (0.1 * sin(u * 4.2 + 0.6) + uBend * 2.2 * sin(u * 3.0 + 0.8));
}
`;

const PANEL_VERTEX = `#version 300 es
in vec2 position;
out vec2 vUv;
out float vDepth;
${RIBBON}
uniform vec2 uSize, uCenter;
uniform vec4 uDash, uSheet;
uniform float uDraw, uIntro, uOpen, uReflect, uFloor;

void main() {
  vUv = position + 0.5;

  float x = uCenter.x + position.x * uSize.x;
  float angle = twistAt(x);
  float y = position.y * uSize.y;
  vec3 ribbon = vec3(x, uCenter.y + y * cos(angle), depthAt(x) + y * sin(angle));

  vec3 dash = vec3(uDash.xy + vec2((position.x + 0.5) * uDraw - 0.5, position.y) * uDash.zw, 0.0);
  vec3 point = mix(dash, ribbon, uIntro);

  // The middle leaves first and the sides are pulled after it.
  float flatten = smoothstep(0.0, 1.0, clamp(uOpen * 1.3 - position.x * position.x * 1.2, 0.0, 1.0));
  point = mix(point, vec3(uSheet.xy + position * uSheet.zw, 0.0), flatten);

  vDepth = mix(point.z / uView.z, 0.15, flatten);
  if (uReflect > 0.5) point.y = 2.0 * uFloor - point.y;
  gl_Position = vec4(point.xy * 2.0 / uView.xy * uView.z, 0.0, uView.z - point.z);
}
`;

const PANEL_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
in float vDepth;
out vec4 result;
uniform sampler2D uImage, uLabel;
uniform vec2 uPixels, uFit;
uniform vec4 uSlot;
uniform vec3 uAccent, uPaper;
uniform float uIntro, uOpen, uReflect, uRadius, uSlotRadius, uZoom, uShift, uDim, uIsOpen, uShade;

float box(vec2 point, vec2 halfSize, float radius) {
  vec2 q = abs(point) - halfSize + radius;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}
float cover(float distance) { return 1.0 - smoothstep(-0.75, 0.75, distance); }

void main() {
  float shape = cover(box((vUv - 0.5) * uPixels, uPixels * 0.5, min(uRadius, uPixels.y * 0.5)));

  // The picture fills the panel, then settles into its place on the page.
  vec2 slotSize = uSlot.zw - uSlot.xy;
  vec2 inside = (vUv - uSlot.xy) / slotSize;
  vec2 uv = (inside - 0.5) * uFit * uZoom + 0.5;
  uv.x += uShift;
  vec3 picture = texture(uImage, vec2(uv.x, 1.0 - uv.y), uReflect * 3.5).rgb;
  float slot = cover(box((inside - 0.5) * slotSize * uPixels, slotSize * uPixels * 0.5, uSlotRadius));

  float gallery = 1.0 - uOpen;
  float light = mix(1.0, clamp(0.72 + vDepth * 1.9, 0.38, 1.0), gallery * uShade);
  picture *= light;
  picture *= mix(1.0, 0.3 + 0.7 * smoothstep(0.0, 0.42, vUv.y), gallery * uShade);
  vec4 label = texture(uLabel, vec2(vUv.x, 1.0 - vUv.y));
  picture = mix(picture, label.rgb / max(label.a, 0.001), label.a * (1.0 - uReflect) * smoothstep(0.7, 1.0, uIntro) * smoothstep(0.25, 0.0, uOpen));

  vec3 color = mix(uPaper, picture, mix(1.0, slot, uIsOpen * smoothstep(0.0, 0.1, uOpen)));
  color = mix(uAccent, color, smoothstep(0.12, 0.6, uIntro)) * uDim;

  float alpha = shape;
  if (uReflect > 0.5) alpha *= 0.34 * pow(smoothstep(0.62, 0.0, vUv.y), 1.6) * gallery * smoothstep(0.5, 1.0, uIntro);
  result = vec4(color * alpha, alpha);
}
`;

const FLOOR_VERTEX = `#version 300 es
in vec2 position;
out vec2 vPoint;
void main() { vPoint = position; gl_Position = vec4(position, 0.0, 1.0); }
`;

/** A faint grid on the floor the panels stand over. */
const FLOOR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
out vec4 result;
uniform vec3 uView, uLine;
uniform float uFloor, uTravel, uStrength;

void main() {
  float y = vPoint.y * uView.y * 0.5;
  if (y > -1.0) discard;
  float reach = uFloor / y;
  vec2 ground = vec2(vPoint.x * uView.x * 0.5 * reach + uTravel, uView.z * (1.0 - reach)) / (uView.y * 0.13);
  vec2 width = fwidth(ground);
  vec2 lines = 1.0 - smoothstep(vec2(0.0), width * 1.3, abs(fract(ground - 0.5) - 0.5));
  float fade = exp(-max(reach - 0.6, 0.0) * 1.3) * (1.0 - smoothstep(0.55, 1.0, abs(vPoint.x)));
  float alpha = max(lines.x, lines.y) * fade * uStrength;
  result = vec4(uLine * alpha, alpha);
}
`;

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const isVideo = (src: string) => /\.(mp4|webm)$/i.test(src);

type Cover = {
  texture: WebGLTexture;
  source: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement | null;
  aspect: number;
  /** Eased picture zoom, so hover never snaps. */
  zoom: number;
  /** Whether a video has drawn its first frame. */
  drawn: boolean;
};

/** A row of pictures on one bending ribbon. Each can flatten out into a page. */
export function createGallery(canvas: HTMLCanvasElement, projects: Project[]) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  const panel = gl && createProgram(gl, PANEL_VERTEX, PANEL_FRAGMENT);
  const floor = gl && createProgram(gl, FLOOR_VERTEX, FLOOR_FRAGMENT);
  if (!gl || !panel || !floor) return null;

  const state: GalleryState = {
    draw: 0,
    intro: 0,
    progress: 0,
    bend: 0,
    open: 0,
    openIndex: -1,
    hover: -1,
    sheet: { left: 0, top: 0, width: 1, height: 1 },
    slot: { left: 0, top: 0, width: 1, height: 1 },
  };

  const triangle = gl.createVertexArray();
  gl.bindVertexArray(triangle);
  bindFullscreenTriangle(gl);

  const mesh = gl.createVertexArray();
  gl.bindVertexArray(mesh);
  const vertices: number[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const [x0, x1] = [column / COLUMNS - 0.5, (column + 1) / COLUMNS - 0.5];
      const [y0, y1] = [row / ROWS - 0.5, (row + 1) / ROWS - 0.5];
      vertices.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const createTexture = (pixel: number[]) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(pixel));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return texture;
  };
  const upload = (texture: WebGLTexture, source: TexImageSource) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  const covers: Cover[] = projects.map(() => ({ texture: createTexture([40, 40, 37, 255]), source: null, aspect: 1.5, zoom: 0.96, drawn: false }));
  const labels = projects.map(() => createTexture([0, 0, 0, 0]));

  const loadCover = (index: number) => {
    const cover = covers[index];
    const { src } = projects[index].cover;
    if (!src) {
      const art = createArtCanvas();
      const ctx = art.getContext("2d");
      if (!ctx) return;
      drawCover(ctx, index, artTime());
      cover.source = art;
      upload(cover.texture, art);
    } else if (isVideo(src)) {
      const video = document.createElement("video");
      Object.assign(video, { src, muted: true, loop: true, playsInline: true, preload: "auto" });
      cover.source = video;
    } else {
      const image = new Image();
      cover.source = image;
      image.onload = () => {
        cover.aspect = image.naturalWidth / image.naturalHeight;
        if (!gl.isContextLost()) upload(cover.texture, image);
      };
      image.src = src;
    }
  };

  const drawVideo = (cover: Cover, video: HTMLVideoElement) => {
    if (video.readyState < 2) return;
    cover.aspect = video.videoWidth / video.videoHeight;
    cover.drawn = true;
    upload(cover.texture, video);
  };

  /** Plays only the video in focus. The others wait on their first or last frame. */
  const playOnly = (focus: number) => {
    covers.forEach((cover, index) => {
      const { source } = cover;
      if (!(source instanceof HTMLVideoElement)) return;
      if (index !== focus) source.pause();
      else if (source.paused) source.play().catch(() => {});
      if (!cover.drawn) drawVideo(cover, source);
    });
  };

  /** Keeps videos and placeholder artwork moving. Only the panel in focus redraws. */
  let artAt = 0;
  const animateCover = (index: number, time: number) => {
    const { source, texture } = covers[index];
    if (source instanceof HTMLVideoElement) {
      drawVideo(covers[index], source);
    } else if (source instanceof HTMLCanvasElement && time - artAt > ART_INTERVAL) {
      const ctx = source.getContext("2d");
      if (!ctx) return;
      artAt = time;
      drawCover(ctx, index, time);
      upload(texture, source);
    }
  };

  const layout = { width: 1, height: 1, distance: 1, panelWidth: 1, panelHeight: 1, pitch: 1, start: 0, travel: 1, drop: DROP, bow: 1, shade: 1 };

  const drawLabels = () => {
    const dpr = Math.min(window.devicePixelRatio, 2);
    const { panelWidth, panelHeight } = layout;
    const family = getComputedStyle(document.body).fontFamily;
    projects.forEach(({ title }, index) => {
      const sheet = document.createElement("canvas");
      sheet.width = Math.round(panelWidth * dpr);
      sheet.height = Math.round(panelHeight * dpr);
      const ctx = sheet.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      const inset = Math.max(18, panelWidth * 0.04);
      const size = Math.max(22, panelWidth * 0.052);
      ctx.fillStyle = colors.bone;
      ctx.font = `600 ${size}px ${family}`;
      ctx.letterSpacing = `${-size * 0.05}px`;
      ctx.textBaseline = "alphabetic";
      // On phones the name stands under the row instead.
      if (layout.bow === 1) ctx.fillText(title, inset, panelHeight - inset - size * 0.1);
      const radius = size * 0.62;
      const x = panelWidth - inset - radius;
      const y = panelHeight - inset - radius * 0.72;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = colors.vermilion;
      ctx.fill();
      ctx.beginPath();
      const arm = radius * 0.32;
      ctx.moveTo(x - arm, y + arm);
      ctx.lineTo(x + arm, y - arm);
      ctx.moveTo(x - arm * 0.7, y - arm);
      ctx.lineTo(x + arm, y - arm);
      ctx.lineTo(x + arm, y + arm * 0.7);
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = Math.max(1.8, radius * 0.15);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      upload(labels[index], sheet);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    });
  };

  const resize = () => {
    fitCanvas(canvas, 2);
    const { clientWidth: width, clientHeight: height } = canvas;
    const narrow = width < 640;
    const panelWidth = narrow ? width * 0.848 : Math.min(width * 0.45, height * 0.72);
    const panelHeight = narrow ? panelWidth / 1.5 : panelWidth / 1.55;
    const pitch = panelWidth + Math.max(12, width * 0.011);
    const start = -width / 2 + width * (narrow ? 0.076 : 0.098) + panelWidth / 2;
    Object.assign(layout, {
      width,
      height,
      distance: height * 1.6,
      panelWidth,
      panelHeight,
      pitch,
      start,
      travel: Math.max((projects.length - 1) * pitch + start * 2, 1),
      ...(narrow ? PHONE : { drop: DROP, bow: 1, shade: 1 }),
    });
    drawLabels();
  };

  const centerY = () => -layout.height * layout.drop;
  const panelX = (index: number) => layout.start + index * layout.pitch - layout.travel * state.progress;

  const accent = toRgb(colors.vermilion);
  const paper = toRgb(colors.bone);
  let loaded = 0;

  const render = () => {
    // One cover per frame, so preparing the row never drops frames.
    if (loaded < projects.length) loadCover(loaded++);

    const { width, height, distance, panelWidth, panelHeight, pitch } = layout;
    const { sheet, slot, open, openIndex, intro, progress } = state;
    const count = projects.length;
    const focus = openIndex >= 0 && open > 0 ? openIndex : state.hover >= 0 ? state.hover : Math.round(progress * (count - 1));
    // Once a project is fully open, its page shows the picture instead.
    const moving = intro > 0 && open < 1 && loaded > focus;
    playOnly(moving ? focus : -1);
    if (moving) animateCover(focus, artTime());

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const floorY = centerY() - panelHeight * 0.53 - height * 0.012;

    gl.useProgram(floor.program);
    gl.bindVertexArray(triangle);
    gl.uniform3f(floor.uniform("uView"), width, height, distance);
    gl.uniform3f(floor.uniform("uLine"), ...paper);
    gl.uniform1f(floor.uniform("uFloor"), floorY);
    gl.uniform1f(floor.uniform("uTravel"), layout.travel * progress);
    gl.uniform1f(floor.uniform("uStrength"), 0.24 * intro * (1 - open));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const { program, uniform } = panel;
    gl.useProgram(program);
    gl.bindVertexArray(mesh);
    gl.uniform3f(uniform("uView"), width, height, distance);
    gl.uniform1f(uniform("uBend"), state.bend * (1 - open));
    gl.uniform1f(uniform("uBow"), layout.bow);
    gl.uniform1f(uniform("uShade"), layout.shade);
    gl.uniform1f(uniform("uFloor"), floorY);
    gl.uniform2f(uniform("uSize"), panelWidth, panelHeight);
    gl.uniform3f(uniform("uAccent"), ...accent);
    gl.uniform3f(uniform("uPaper"), ...paper);
    gl.uniform1i(uniform("uImage"), 0);
    gl.uniform1i(uniform("uLabel"), 1);
    gl.uniform1f(uniform("uOpen"), open);

    // The dashes become the three panels in view, wherever the row is.
    const firstDash = clamp(Math.floor(progress * (count - 1)), 0, Math.max(count - 3, 0));

    const drawPanel = (index: number, reflect: boolean) => {
      const x = panelX(index);
      const isOpen = index === openIndex;
      const nearby = Math.abs(x) < width * 0.5 + pitch;
      if (!nearby && !isOpen && Math.abs(index - openIndex) > 1) return;

      const order = index - firstDash;
      const share = clamp(intro * 1.24 - Math.max(order, 0) * 0.08);
      const dashX = (clamp(order, -1, 3) - 1) * (DASH.width + DASH.gap);
      const dashDraw = order >= 0 && order < 3 ? clamp(state.draw * 3 - order) : 0;

      // Neighbours wait at the edges of the page.
      const side = Math.sign(index - openIndex);
      const steps = Math.abs(index - openIndex) - 1;
      const boxWidth = isOpen ? sheet.width : panelWidth;
      const boxHeight = isOpen ? sheet.height : sheet.height * 0.78;
      const boxX = sheet.left + sheet.width / 2 - width / 2 + (isOpen ? 0 : side * (sheet.width / 2 + pitch - panelWidth / 2 + steps * pitch));
      const boxY = height / 2 - sheet.top - sheet.height / 2;

      const w = mix(mix(DASH.width, panelWidth, share), boxWidth, open);
      const h = mix(mix(DASH.height, panelHeight, share), boxHeight, open);

      const settle = isOpen ? open : 0;
      const x0 = mix(0, (slot.left - sheet.left) / sheet.width, settle);
      const x1 = mix(1, (slot.left + slot.width - sheet.left) / sheet.width, settle);
      const y1 = mix(1, 1 - (slot.top - sheet.top) / sheet.height, settle);
      const y0 = mix(0, 1 - (slot.top + slot.height - sheet.top) / sheet.height, settle);

      const cover = covers[index];
      const ratio = ((x1 - x0) * w) / ((y1 - y0) * h) / cover.aspect;
      if (!reflect) cover.zoom += ((state.hover === index ? 0.92 : 0.98) - cover.zoom) * 0.08;

      gl.uniform2f(uniform("uCenter"), x, centerY());
      gl.uniform4f(uniform("uDash"), dashX, 0, DASH.width, DASH.height);
      gl.uniform4f(uniform("uSheet"), boxX, boxY, boxWidth, boxHeight);
      gl.uniform1f(uniform("uDraw"), mix(dashDraw, 1, clamp(share * 3)));
      gl.uniform1f(uniform("uIntro"), share);
      gl.uniform1f(uniform("uReflect"), reflect ? 1 : 0);
      gl.uniform2f(uniform("uPixels"), w, h);
      gl.uniform2f(uniform("uFit"), Math.min(ratio, 1), Math.min(1 / ratio, 1));
      gl.uniform4f(uniform("uSlot"), x0, y0, x1, y1);
      gl.uniform1f(uniform("uRadius"), RADIUS);
      gl.uniform1f(uniform("uSlotRadius"), mix(RADIUS, SLOT_RADIUS, settle));
      gl.uniform1f(uniform("uZoom"), mix(cover.zoom, 1, settle));
      // Pictures lag behind their frames a little as the row moves.
      gl.uniform1f(uniform("uShift"), clamp(x / width, -1, 1) * 0.036 * (1 - settle));
      gl.uniform1f(uniform("uDim"), isOpen ? 1 : 1 - open * 0.65);
      gl.uniform1f(uniform("uIsOpen"), isOpen ? 1 : 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, labels[index]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, cover.texture);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 2);
    };

    if (intro > 0.4 && open < 1) projects.forEach((_, index) => drawPanel(index, true));
    projects.forEach((_, index) => index !== openIndex && drawPanel(index, false));
    if (openIndex >= 0) drawPanel(openIndex, false);
  };

  /** The panel under a point on the canvas, or -1. Follows the ribbon while it is at rest. */
  const hit = (pointX: number, pointY: number) => {
    const { width, height, panelWidth, panelHeight } = layout;
    if (state.intro < 1 || state.open > 0) return -1;
    const x = pointX - width / 2;
    const y = height / 2 - pointY;
    const scale = (at: number) => 1 / (1 - 0.15 * layout.bow * Math.cos((6.2832 * (at / width + 0.2)) / 0.98));
    return projects.findIndex((_, index) => {
      const left = panelX(index) - panelWidth / 2;
      const right = left + panelWidth;
      if (x < left * scale(left) || x > right * scale(right)) return false;
      const zoom = scale(x);
      return Math.abs(y - centerY() * zoom) < (panelHeight / 2) * zoom;
    });
  };

  /** The video on a panel, to keep it in step with the one on the project page. */
  const videoOf = (index: number) => {
    const source = covers[index]?.source;
    return source instanceof HTMLVideoElement ? source : null;
  };

  const dispose = () => {
    covers.forEach(({ source }) => source instanceof HTMLVideoElement && source.pause());
    covers.forEach(({ texture }) => gl.deleteTexture(texture));
    labels.forEach((texture) => gl.deleteTexture(texture));
    gl.deleteProgram(panel.program);
    gl.deleteProgram(floor.program);
  };

  resize();
  return { state, layout, render, resize, hit, videoOf, rest: () => playOnly(-1), dispose };
}

export type Gallery = NonNullable<ReturnType<typeof createGallery>>;
