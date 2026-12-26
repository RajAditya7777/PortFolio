import { site } from "./site";

type ProjectImage = {
  /** Path inside /public, image or .mp4/.webm. Leave null to show placeholder artwork. */
  src: string | null;
  alt: string;
};

export type Project = {
  /** Used in the address: /projects/<slug>. */
  slug: string;
  title: string;
  summary: string;
  year: string;
  role: string;
  stack: string[];
  /** Leave null to hide the button. */
  live: string | null;
  source: string | null;
  /** Shown in the gallery and first on the project page. A 3:2 image or short video fits best. */
  cover: ProjectImage;
  images: ProjectImage[];
};

const placeholder = (slug: string, title: string): Project => ({
  slug,
  title,
  summary: "Placeholder. One or two lines on what this project does, who it is for and what you built.",
  year: "Year",
  role: "Your role",
  stack: ["Tech one", "Tech two", "Tech three"],
  live: null,
  source: null,
  cover: { src: null, alt: `${title}, cover placeholder` },
  images: Array.from({ length: 4 }, (_, index) => ({ src: null, alt: `${title}, screenshot placeholder ${index + 1}` })),
});

/** TODO: replace with real projects. Shown in this order; four to eight works best. */
export const projects: Project[] = [
  placeholder("project-one", "Project One"),
  placeholder("project-two", "Project Two"),
  placeholder("project-three", "Project Three"),
  placeholder("project-four", "Project Four"),
  placeholder("project-five", "Project Five"),
  placeholder("project-six", "Project Six"),
];

/** Browser tab title while a project is open. */
export const projectTitle = (project: Project) => `${project.title}, ${site.firstName} ${site.lastName}`;
