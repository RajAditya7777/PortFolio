export type Track = {
  title: string;
  artist: string;
  /** Path inside /public. MP3 and M4A play in every browser. */
  src: string;
  /** The part to play, in seconds, e.g. [62, 95]. Leave it out to play the whole file. */
  part?: [from: number, to: number];
  /** Colours of its cassette: the shell, then the label. */
  shell: string;
  label: string;
};

/** The site's music. Each track loops until the visitor changes it. */
export const tracks: Track[] = [
  { title: "The End of the World", artist: "SIENNA SPIRO", src: "/music/the-end-of-the-world.m4a", shell: "#ff4a1c", label: "#e4e2dd" },
  { title: "Loser", artist: "Tame Impala", src: "/music/loser.m4a", shell: "#e4e2dd", label: "#ff4a1c" },
  { title: "End of Beginning", artist: "Djo", src: "/music/end-of-beginning.m4a", shell: "#8f8a82", label: "#e4e2dd" },
];
