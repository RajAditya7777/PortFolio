import { site } from "@/config/site";
import { MOTION_REDUCED } from "./gsap";

/** The shape both films are cut for, until the browser has read the real size. */
const WIDTH = 1920;
const HEIGHT = 1200;

let reel: ReturnType<typeof createReel> | null = null;

function createReel(narrow: boolean) {
  const { src, phoneSrc, still } = site.showreel;
  const video = document.createElement("video");
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto", src: narrow ? phoneSrc : src });

  // Browsers pause a video that leaves the page, so it always has a place to be.
  const park = () => {
    video.className = "hidden";
    document.body.append(video);
  };
  park();

  const reduced = window.matchMedia(MOTION_REDUCED).matches;
  if (reduced) video.addEventListener("loadedmetadata", () => (video.currentTime = still), { once: true });

  let wanted = false;
  // A phone saving power refuses to start a video on its own. The first touch then starts it.
  const retry = () => {
    if (wanted) void video.play().catch(() => undefined);
  };

  return {
    element: video,
    ready: () => video.readyState >= 2,
    size: () => ({ width: video.videoWidth || WIDTH, height: video.videoHeight || HEIGHT }),
    /** Plays or holds the film. With reduced motion it stays on one still frame. */
    play(on: boolean) {
      if (reduced || on === wanted) return;
      wanted = on;
      if (!on) return video.pause();
      video.play().catch(() => window.addEventListener("pointerup", retry, { once: true }));
    },
    /**
     * Opened or closed in the player. Opening starts the film over, so its soundtrack begins at
     * the beginning. Asking to watch plays it even with reduced motion.
     */
    watch(on: boolean) {
      if (on) video.currentTime = 0;
      else {
        park();
        video.muted = true;
      }
      if (on || (wanted && !reduced)) {
        return void video.play().catch(() => {
          if (video.muted) return;
          video.muted = true;
          void video.play().catch(() => undefined);
        });
      }
      video.pause();
      if (reduced) video.currentTime = still;
    },
  };
}

/** One film for the whole visit, so it carries on where it was when you scroll back to it. */
export function getReel() {
  reel ??= createReel(window.innerWidth < 640);
  return reel;
}
