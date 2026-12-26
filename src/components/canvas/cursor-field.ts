import * as THREE from "three";
import { roles } from "@/config/roles";
import { colors } from "@/lib/colors";
import { VANISH } from "./vanish";

type Size = { width: number; height: number };
type Screen = Size & { dpr: number };
type Point = { x: number; y: number };
/** The box a cursor may wander in, in pixels from the top left. */
type Zone = { left: number; right: number; top: number; bottom: number };

/** The picture is 8 tags wide and 2 tags high. All drawing below is in tag heights. */
const PICTURE = { width: 8, height: 2 };
const TAG_PIXELS = 128;
/** Every arrow starts this far into the picture, so it stays put when the name changes. */
const INSET = 0.4;
/** From the tip of the arrow to the corner of its tag. */
const TAG_OFFSET = { x: 0.5, y: 0.44 };
const TAG_PADDING = 0.42;
const FONT = 0.47;

/** Seconds a name stays, picked at random between the two, and how long the change takes. */
const HOLD = [5, 10];
const SWAP_DURATION = 1.05;
/** Seconds between two glides. */
const REST = [1.6, 3.8];
/** Seconds after the name appears that the first cursor forms, and the gap to the next. */
const ENTER_DELAY = 0.75;
const ENTER_GAP = 0.22;
/** How far away the visitor's pointer starts pushing a cursor, and how hard, in pixels. */
const PUSH = { reach: 150, force: 54 };

const LOOKS = [
  { fill: colors.vermilion, text: colors.ink },
  { fill: colors.ink, text: colors.bone },
  { fill: "#ffffff", text: colors.ink },
];

function getLayout({ width, height }: Size): { tag: number; zones: Zone[] } {
  if (width < height) {
    // Tall screens: the device takes the full width, so they pass over its edges.
    const box = (top: number, bottom: number, left: number, right: number) => ({
      left: width * left,
      right: width * right,
      top: height * top,
      bottom: height * bottom,
    });
    return {
      tag: Math.min(width * 0.078, height * 0.04),
      zones: [box(0.375, 0.392, 0.3, 0.98), box(0.6, 0.67, 0.02, 0.62), box(0.8, 0.86, 0.36, 0.98)],
    };
  }
  const room = (width - height * 0.6) / 2;
  const edge = width * 0.035;
  const box = (top: number, bottom: number, left: number, right: number) => ({
    left,
    right,
    top: height * top,
    bottom: height * bottom,
  });
  return {
    tag: Math.min(height * 0.058, room * 0.115),
    zones: [
      box(0.55, 0.83, edge, room),
      box(0.6, 0.68, width - room, width - edge),
      box(0.76, 0.84, width - room, width - edge),
    ],
  };
}

const VERTEX = `
uniform vec2 uCentre;
uniform vec2 uScreen;
uniform vec2 uSize;
uniform float uTurn;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec2 p = position.xy * uSize * 0.5;
  p = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn)) * p;
  vec2 at = (uCentre + vec2(p.x, -p.y)) / uScreen;
  gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
}
`;

const FRAGMENT = `
varying vec2 vUv;
uniform sampler2D uCurrent;
uniform sampler2D uNext;
uniform float uSwap;
uniform float uSplit;
uniform float uKeep;
uniform float uDetail;
uniform float uTime;
uniform vec2 uSize;
uniform vec2 uBounds;

/**
 * The texture holds colour in its upper half, and in its lower half the outline and shadow.
 * The level of detail is fixed: left to the GPU, it jumps at every cell edge and leaves streaks.
 */
vec4 cutOut(sampler2D picture, vec2 uv) {
  // Stays clear of the seam between the halves, where smaller texture sizes blend them.
  uv = clamp(uv, vec2(0.01, 0.06), vec2(0.99, 0.94));
  vec3 ink = textureLod(picture, vec2(uv.x, 0.5 + uv.y * 0.5), uDetail).rgb;
  vec2 mask = pow(textureLod(picture, vec2(uv.x, uv.y * 0.5), uDetail).rg, vec2(0.4545));
  return vec4(ink * mask.r, mask.r + mask.g * 0.3 * (1.0 - mask.r));
}

#define PICTURE(picture, uv) cutOut(picture, uv)
#define KEEP uKeep
#define SPREAD 3.0
${VANISH}

void main() {
  vec4 color = uSwap > 0.0 ? swapped() : cutOut(uCurrent, vUv) * uKeep;
  gl_FragColor = vec4(color.a > 0.0 ? color.rgb / color.a : vec3(0.0), color.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}
`;

const random = (from: number, to: number) => from + Math.random() * (to - from);

function shuffle<T>(items: T[]) {
  const deck = [...items];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Paints an arrow with its name tag. Returns how wide it is, in tag heights. */
function paint(canvas: HTMLCanvasElement, role: string, { fill, text }: (typeof LOOKS)[number]) {
  const context = canvas.getContext("2d");
  if (!context) return 0;
  const half = canvas.height / 2;

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.font = `600 ${FONT * TAG_PIXELS}px ${getComputedStyle(document.body).fontFamily}`;
  context.letterSpacing = `${-0.035 * FONT * TAG_PIXELS}px`;
  const tagWidth = context.measureText(role).width / TAG_PIXELS + TAG_PADDING * 2;
  const width = TAG_OFFSET.x + tagWidth;
  const left = INSET * TAG_PIXELS;
  const top = ((PICTURE.height - TAG_OFFSET.y - 1) / 2) * TAG_PIXELS;

  const outline = () => {
    context.beginPath();
    context.moveTo(0.05, 0.05);
    context.lineTo(0.62, 0.27);
    context.lineTo(0.36, 0.36);
    context.lineTo(0.27, 0.62);
    context.closePath();
    context.lineJoin = "round";
    context.lineWidth = 0.1;
    context.stroke();
    context.fill();
    context.beginPath();
    context.roundRect(TAG_OFFSET.x, TAG_OFFSET.y, tagWidth, 1, [0.16, 0.36, 0.36, 0.36]);
    context.fill();
  };

  context.globalCompositeOperation = "source-over";
  context.fillStyle = fill;
  context.fillRect(0, 0, canvas.width, half);
  context.fillStyle = text;
  context.textBaseline = "alphabetic";
  context.fillText(role, left + (TAG_OFFSET.x + TAG_PADDING) * TAG_PIXELS, top + (TAG_OFFSET.y + 0.5 + FONT * 0.35) * TAG_PIXELS);

  context.fillStyle = "#000";
  context.fillRect(0, half, canvas.width, half);
  context.globalCompositeOperation = "lighter";
  context.setTransform(TAG_PIXELS, 0, 0, TAG_PIXELS, left, half + top);
  context.fillStyle = context.strokeStyle = "#f00";
  outline();
  // Only the shadow lands on the canvas: the shape that casts it is far off to the side.
  context.setTransform(TAG_PIXELS, 0, 0, TAG_PIXELS, left - canvas.width * 2, half + top);
  context.shadowColor = "#0f0";
  context.shadowBlur = 14;
  context.shadowOffsetX = canvas.width * 2;
  context.shadowOffsetY = 5;
  outline();
  context.shadowColor = "transparent";
  return width;
}

function createPicture() {
  const canvas = document.createElement("canvas");
  canvas.width = PICTURE.width * TAG_PIXELS;
  canvas.height = PICTURE.height * TAG_PIXELS * 2;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, texture, width: 0 };
}

class Cursor {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  role: string;
  private pictures = [createPicture(), createPicture()];
  private look: (typeof LOOKS)[number];
  private seed = Math.random() * 100;
  /** Where in its zone it is heading, from 0 to 1 on both axes. */
  private goal = { x: Math.random(), y: Math.random() };
  /** Follows the goal, then `at` follows this: two steps make it set off and arrive softly. */
  private lead: Point | null = null;
  /** The left end of the cursor, and its middle height. */
  private at = { x: 0, y: 0 };
  private pushed = { x: 0, y: 0 };
  private turn = 0;
  private rest = random(REST[0], REST[1]);
  private wait: number;
  private swap = 0;
  private shown = false;

  constructor(index: number, geometry: THREE.PlaneGeometry) {
    this.look = LOOKS[index];
    this.role = roles[index];
    this.wait = ENTER_DELAY + index * ENTER_GAP;
    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uCentre: { value: new THREE.Vector2() },
          uScreen: { value: new THREE.Vector2(1, 1) },
          uSize: { value: new THREE.Vector2(1, 1) },
          uTurn: { value: 0 },
          uCurrent: { value: this.pictures[0].texture },
          uNext: { value: this.pictures[1].texture },
          uSwap: { value: 0 },
          uSplit: { value: 0.0006 },
          uKeep: { value: 0 },
          uDetail: { value: 0 },
          uTime: { value: 0 },
          uBounds: { value: new THREE.Vector2(0.12, 0.88) },
        },
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1 + index;
  }

  /** Paints the name that comes next, ahead of time, so the change itself has nothing to load. */
  prepare(role: string) {
    this.role = role;
    const [, next] = this.pictures;
    next.width = paint(next.canvas, role, this.look);
    next.texture.needsUpdate = true;
  }

  /** Returns true when a change has just finished and it needs its next name. */
  update(step: number, time: number, tag: number, zone: Zone, screen: Screen, pointer: Point, still: boolean) {
    const { uniforms } = this.mesh.material;
    let finished = false;
    this.wait -= step;
    if (still && this.shown) this.wait = 1;
    if (this.wait <= 0) {
      this.swap = still ? 1 : Math.min(-this.wait / SWAP_DURATION, 1);
      if (this.swap >= 1) {
        this.pictures.reverse();
        uniforms.uCurrent.value = this.pictures[0].texture;
        uniforms.uNext.value = this.pictures[1].texture;
        uniforms.uKeep.value = 1;
        this.shown = finished = true;
        this.swap = 0;
        this.wait = random(HOLD[0], HOLD[1]);
      }
    }

    this.rest -= step;
    if (this.rest <= 0 && !still) {
      this.rest = random(REST[0], REST[1]);
      // Always a clear move to the other side, never a twitch on the spot.
      this.goal = { x: (this.goal.x + random(0.35, 0.65)) % 1, y: Math.random() };
    }
    // Makes room for the wider of the two names while they change.
    const wide = Math.max(this.shown ? this.pictures[0].width : 0, this.swap > 0 || !this.shown ? this.pictures[1].width : 0) * tag;
    const span = Math.max(zone.right - zone.left - wide, 0);
    const goal = {
      x: zone.left + this.goal.x * span,
      y: zone.top + this.goal.y * (zone.bottom - zone.top),
    };
    if (!this.lead) {
      this.lead = { ...goal };
      this.at = { ...goal };
    }
    const ease = 1 - Math.exp(-step * 3.4);
    const before = this.at.x;
    this.lead.x += (goal.x - this.lead.x) * ease;
    this.lead.y += (goal.y - this.lead.y) * ease;
    this.at.x += (this.lead.x - this.at.x) * ease;
    this.at.y += (this.lead.y - this.at.y) * ease;
    const speed = step > 0 ? (this.at.x - before) / step / tag : 0;

    const phase = time + this.seed;
    let x = this.at.x + (still ? 0 : Math.sin(phase * 0.7) * tag * 0.08);
    let y = this.at.y + (still ? 0 : Math.sin(phase * 1.1) * tag * 0.12);

    // The visitor's pointer pushes them away, and they float back.
    const away = { x: x + wide / 2 - ((pointer.x + 1) / 2) * screen.width, y: y - ((pointer.y + 1) / 2) * screen.height };
    const distance = Math.max(Math.hypot(away.x, away.y), 1);
    const force = still ? 0 : Math.max(0, 1 - distance / PUSH.reach) * PUSH.force;
    const give = 1 - Math.exp(-step * 4);
    this.pushed.x += ((away.x / distance) * force - this.pushed.x) * give;
    this.pushed.y += ((away.y / distance) * force - this.pushed.y) * give;
    x += this.pushed.x;
    y += this.pushed.y;

    // Leans into the glide, like something held by its tip.
    this.turn += (THREE.MathUtils.clamp(speed * 0.022, -0.11, 0.11) - this.turn) * (1 - Math.exp(-step * 6));
    const grow = this.shown ? 1 - Math.sin(Math.PI * this.swap) * 0.05 : 0.8 + 0.2 * (1 - (1 - this.swap) ** 3);
    uniforms.uCentre.value.set(x + (PICTURE.width / 2 - INSET) * tag * grow, y);
    uniforms.uScreen.value.set(screen.width, screen.height);
    uniforms.uSize.value.set(PICTURE.width * tag * grow, PICTURE.height * tag * grow);
    uniforms.uTurn.value = still ? 0 : -this.turn;
    uniforms.uDetail.value = Math.max(0, Math.log2(TAG_PIXELS / (tag * screen.dpr)));
    uniforms.uSwap.value = this.swap;
    uniforms.uTime.value = time;
    return finished;
  }

  dispose() {
    this.pictures.forEach(({ texture }) => texture.dispose());
    this.mesh.material.dispose();
  }
}

/** The three cursors, and the deck of names they draw from. */
export class CursorField {
  readonly group = new THREE.Group();
  private geometry = new THREE.PlaneGeometry(2, 2);
  private cursors: Cursor[];
  private deck: string[] = [];
  private time = 0;
  private painted = false;

  constructor(private still: boolean) {
    this.cursors = LOOKS.map((_, index) => new Cursor(index, this.geometry));
    this.group.add(...this.cursors.map(({ mesh }) => mesh));
  }

  /** The next name that no cursor is showing. */
  private draw(): string {
    if (!this.deck.length) this.deck = shuffle(roles);
    const role = this.deck.pop()!;
    return this.cursors.some((cursor) => cursor.role === role) ? this.draw() : role;
  }

  update(step: number, revealed: boolean, screen: Screen, pointer: Point) {
    if (revealed) this.time += step;
    // The names need the site's font, which has loaded by the time the preloader ends.
    if (revealed && !this.painted) {
      this.painted = true;
      this.cursors.forEach((cursor) => cursor.prepare(cursor.role));
    }
    if (!this.painted) return;
    const { tag, zones } = getLayout(screen);
    this.cursors.forEach((cursor, index) => {
      if (cursor.update(step, this.time, tag, zones[index], screen, pointer, this.still)) cursor.prepare(this.draw());
    });
  }

  dispose() {
    this.cursors.forEach((cursor) => cursor.dispose());
    this.geometry.dispose();
  }
}
