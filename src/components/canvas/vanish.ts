/** Size of one dissolving cell, in CSS pixels. */
const CELL = 6.5;

/**
 * The change from one picture to the next, shared by the devices and the cursors: a wavy front
 * climbs the old one. Behind it the picture breaks into a mesh of small lenses, takes on
 * rainbow bands and thins out to a film. The new one forms underneath from the top down,
 * through the same mesh. Both lean to teal meanwhile.
 *
 * Needs `vUv`, uniforms `uCurrent`, `uNext`, `uSwap`, `uSplit`, `uTime`, `uSize` and `uBounds`,
 * and three macros: PICTURE(sampler, uv), KEEP (0 hides the old picture) and SPREAD (strength
 * of the bending, higher for small pictures).
 */
export const VANISH = `
const float SOFT = 0.62;
const float WAVE = 0.2;

vec4 split(sampler2D picture, vec2 uv, vec2 offset) {
  vec4 r = PICTURE(picture, uv + offset);
  vec4 g = PICTURE(picture, uv);
  vec4 b = PICTURE(picture, uv - offset);
  return vec4(r.r, g.g, b.b, max(g.a, max(r.a, b.a) * 0.75));
}

/** The picture (premultiplied) at a given stage of decay: 0 is whole, 1 is gone. */
vec4 dissolve(sampler2D picture, float decay, float hue) {
  vec2 cells = uSize / ${CELL.toFixed(1)};
  vec2 local = fract(vUv * cells) - 0.5;
  float band = smoothstep(0.0, 0.35, decay) * (1.0 - smoothstep(0.75, 1.0, decay));

  // Every cell is a small lens: it shows more of the picture than it covers.
  vec2 uv = vUv + local / cells * band * 5.0;
  uv.y += band * 0.018 * SPREAD * sin(vUv.x * uSize.x * 0.012 + uTime * 5.0);
  vec4 color = split(picture, uv, vec2(uSplit + band * 0.0045 * SPREAD, band * 0.002 * SPREAD));

  // Teal cast over the whole device while it changes.
  vec3 teal = color.bgr * vec3(0.8, 1.06, 1.0);
  color.rgb = mix(color.rgb, teal, hue);

  float phase = decay * 1.5 + dot(vUv * uSize, vec2(0.0011, 0.0006));
  vec3 rainbow = 0.55 + 0.45 * cos(6.2832 * (phase + vec3(0.0, 0.33, 0.67)));
  float shine = dot(color.rgb, vec3(0.33));
  color.rgb = mix(color.rgb, rainbow * (0.4 * color.a + shine * 0.95), band * 0.55);

  // The mesh opens from the corners of each cell inwards.
  float open = smoothstep(0.25, 0.95, decay);
  float dot_ = length(local) * 1.42;
  float mesh = 1.0 - smoothstep(1.0 - open * 1.15, 1.35 - open * 1.15, dot_);
  float body = mix(1.0, mesh, smoothstep(0.1, 0.4, decay)) * (1.0 - smoothstep(0.55, 0.95, decay));

  // What is left at the end: a faint film that follows the outline.
  float film = PICTURE(picture, vUv).a * smoothstep(0.45, 0.8, decay) * (1.0 - smoothstep(0.85, 1.0, decay));
  return color * body + vec4(vec3(1.0), 1.0) * film * 0.2 * (1.0 - body);
}

vec4 swapped() {
  float height = (vUv.y - uBounds.x) / (uBounds.y - uBounds.x);
  float x = vUv.x * uSize.x * 0.01;
  float wave = WAVE * (0.65 * sin(x * 1.25 + uTime * 2.2) + 0.35 * sin(x * 2.9 - uTime * 3.1));
  float reach = 1.0 + SOFT + 2.0 * WAVE;

  float leaving = smoothstep(0.06, 1.0, uSwap) * reach - WAVE;
  // The new device runs ahead, so its body is there before the old one has gone.
  float arriving = smoothstep(-0.12, 0.8, uSwap) * reach - WAVE;
  float gone = clamp((leaving - height + wave) / SOFT, 0.0, 1.0);
  float missing = 1.0 - clamp((arriving - (1.0 - height) + wave) / SOFT, 0.0, 1.0);
  float hue = smoothstep(0.08, 0.3, uSwap) * (1.0 - smoothstep(0.72, 0.98, uSwap)) * 0.8;

  vec4 old = dissolve(uCurrent, gone, hue) * KEEP;
  vec4 fresh = dissolve(uNext, missing, hue);
  return old + fresh * (1.0 - old.a);
}
`;
