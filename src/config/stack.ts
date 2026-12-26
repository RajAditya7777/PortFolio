import {
  siFastapi,
  siGithub,
  siLangchain,
  siLanggraph,
  siModelcontextprotocol,
  siMongodb,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siPython,
  siPytorch,
  siReact,
  siTypescript,
} from "simple-icons";

export type Tech = {
  name: string;
  /** What it is, in a word or two. */
  kind: string;
  /** Logo outline on a 24 by 24 grid. */
  logo: string;
};

const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;

/** A plain symbol of our own: the icon package has no Pinecone logo. */
const pinecone = {
  title: "Pinecone",
  path: [dot(12, 12, 3.6), dot(4.5, 5, 2.6), dot(19, 4, 2.2), dot(20.5, 14.5, 2.6), dot(13.5, 21, 2.2), dot(4, 18, 3)].join(""),
};

/**
 * The main tools for the role, not every tool: AI first, mixed with full stack. Shown in this
 * order, with an optional shorter name. Any icon from simpleicons.org works. Keep at least nine,
 * so the same card never shows twice at once, and an even number, so light and dark cards
 * alternate. Import this from server components only: the icon package is large, and this way
 * only the logos listed here reach the browser.
 */
const LIST: [icon: { title: string; path: string }, kind: string, name?: string][] = [
  [siPython, "Language"],
  [siLangchain, "LLM apps"],
  [siNextdotjs, "Framework"],
  [siPytorch, "Deep learning"],
  [siTypescript, "Language"],
  [siLanggraph, "AI agents"],
  [siReact, "UI library"],
  [siModelcontextprotocol, "Tools for AI", "MCP"],
  [siNodedotjs, "Runtime"],
  [pinecone, "Vector database"],
  [siFastapi, "Python APIs"],
  [siPostgresql, "Database"],
  [siGithub, "Version control"],
  [siMongodb, "Database"],
];

export const stack: Tech[] = LIST.map(([{ title, path }, kind, name = title]) => ({ name, kind, logo: path }));
