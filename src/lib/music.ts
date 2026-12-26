import { tracks } from "@/config/tracks";

export type MusicState = {
  playing: boolean;
  /** Position of the current track. */
  index: number;
  /** Whether the player is showing. */
  open: boolean;
};

const VOLUME = 0.55;
const FADE_SECONDS = 0.35;
const BANDS = 6;
/** Edges of the frequency bands in Hz, spaced the way we hear them. */
const EDGES = [35, 110, 240, 520, 1200, 3000, 9000];

const INITIAL: MusicState = { playing: false, index: 0, open: false };
let state = INITIAL;
const listeners = new Set<() => void>();

function set(change: Partial<MusicState>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

let audio: HTMLAudioElement | null = null;
let graph: { context: AudioContext; gain: GainNode; analyser: AnalyserNode; bins: Uint8Array<ArrayBuffer> } | null = null;
let pauseTimer = 0;
/** Length of the dip that hides the jump back to the start of a loop. */
const LOOP_FADE_SECONDS = 0.45;
let looping = false;
/** Paused only because the tab is hidden. */
let resumeWhenVisible = false;

/** Start and end of the part being played, in seconds. */
function getPart(element: HTMLAudioElement): [number, number] {
  const length = element.duration || 0;
  const [from, to] = tracks[state.index].part ?? [0, length];
  return [Math.min(from, length), Math.min(to, length)];
}

function load(element: HTMLAudioElement) {
  looping = false;
  element.src = tracks[state.index].src;
}

function getAudio() {
  if (audio) return audio;
  const element = new Audio();
  audio = element;
  element.preload = "auto";
  const rewind = () => {
    [element.currentTime] = getPart(element);
  };
  element.addEventListener("loadedmetadata", rewind);
  element.addEventListener("timeupdate", () => {
    const [from, to] = getPart(element);
    const left = to - element.currentTime;
    if (looping || !state.playing || to - from < 2 || left > LOOP_FADE_SECONDS) return;
    looping = true;
    fade(0, LOOP_FADE_SECONDS * 0.8);
    const { src } = element;
    window.setTimeout(() => {
      // Another track may have been chosen during the fade.
      if (element.src !== src) return;
      looping = false;
      rewind();
      if (state.playing) void start();
    }, LOOP_FADE_SECONDS * 1000);
  });
  load(element);
  return element;
}

/** Routes the sound through an analyser, so visuals can follow it, and a fader. */
function getGraph() {
  if (graph) return graph;
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.7;
  const gain = context.createGain();
  gain.gain.value = 0;
  context.createMediaElementSource(getAudio()).connect(analyser).connect(gain).connect(context.destination);
  graph = { context, gain, analyser, bins: new Uint8Array(analyser.frequencyBinCount) };
  return graph;
}

function fade(to: number, seconds = FADE_SECONDS) {
  if (!graph) return;
  const { gain, context } = graph;
  gain.gain.cancelScheduledValues(context.currentTime);
  gain.gain.setTargetAtTime(to, context.currentTime, seconds / 3);
}

async function start() {
  window.clearTimeout(pauseTimer);
  const element = getAudio();
  // Silent until the fader takes over, so it can't start with a jump.
  if (!graph) element.volume = 0;
  try {
    await element.play();
  } catch {
    return; // The browser refused, or the track is missing.
  }
  const { context } = getGraph();
  element.volume = 1;
  void context.resume();
  fade(VOLUME);
  set({ playing: true });
}

function stop() {
  fade(0);
  window.clearTimeout(pauseTimer);
  pauseTimer = window.setTimeout(() => audio?.pause(), FADE_SECONDS * 1000);
  set({ playing: false });
}

const peaks = new Float32Array(BANDS).fill(0.3);
const floors = new Float32Array(BANDS).fill(0.2);

export const music = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  get: () => state,
  getInitial: () => INITIAL,

  /** Only ever called from a click: the site never starts music by itself. */
  play: () => void start(),
  pause: stop,
  next() {
    const element = getAudio();
    set({ index: (state.index + 1) % tracks.length });
    load(element);
    music.play();
  },
  setOpen(open: boolean) {
    if (state.open !== open) set({ open });
  },
  /** Holds the music while the visitor is in another tab. */
  onVisibility() {
    if (document.hidden && state.playing) {
      resumeWhenVisible = true;
      stop();
    } else if (!document.hidden && resumeWhenVisible) {
      resumeWhenVisible = false;
      void start();
    }
  },
  /** How far through its part the track is, from 0 to 1. */
  progress() {
    if (!audio?.duration) return 0;
    const [from, to] = getPart(audio);
    return Math.min(Math.max((audio.currentTime - from) / (to - from), 0), 1);
  },

  /**
   * Fills `levels` with one value from 0 to 1 per frequency band, low to high. Each band is
   * measured against its own recent range, so quiet passages and quiet bands still move.
   */
  read(levels: Float32Array) {
    if (!graph || !state.playing) return void levels.fill(0);
    const { analyser, bins, context } = graph;
    analyser.getByteFrequencyData(bins);
    const width = context.sampleRate / analyser.fftSize;
    for (let band = 0; band < BANDS; band++) {
      const from = Math.max(1, Math.round(EDGES[band] / width));
      const to = Math.max(from + 1, Math.round(EDGES[band + 1] / width));
      let sum = 0;
      for (let bin = from; bin < to; bin++) sum += bins[bin];
      const value = sum / (to - from) / 255;
      peaks[band] = Math.max(value, peaks[band] - 0.0012, 0.08);
      floors[band] = Math.min(value, floors[band] + 0.0012);
      levels[band] = (value - floors[band]) / Math.max(peaks[band] - floors[band], 0.06);
    }
  },
};

export const MUSIC_BANDS = BANDS;
