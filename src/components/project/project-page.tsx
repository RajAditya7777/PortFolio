import { useId, type Ref } from "react";
import type { Project } from "@/config/projects";
import { ProjectPicture } from "./project-picture";
import { ProjectStory } from "./project-story";
import { ScrollHint } from "./scroll-hint";

type ProjectPageProps = {
  project: Project;
  index: number;
  next: Project;
  nextIndex: number;
  dialogRef: Ref<HTMLDialogElement>;
  onClose: () => void;
  onNext: () => void;
};

const LINKS = [
  { key: "live", label: "Live site" },
  { key: "video", label: "Video" },
  { key: "code", label: "GitHub" },
] as const;

/**
 * The sheet a project opens into: its name, facts and links stay on the left while the story scrolls.
 * On the home page WebGL draws the paper and cover while they move; [data-paper] and [data-slot]
 * then take over in exactly the same place.
 */
export function ProjectPage({ project, index, next, nextIndex, dialogRef, onClose, onNext }: ProjectPageProps) {
  const { title, summary, year, role, links, cover, images } = project;
  const titleId = useId();
  const shownLinks = LINKS.flatMap(({ key, label }) => (links[key] ? [{ label, href: links[key] }] : []));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent text-ink backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Browsers can close a dialog without asking, for example on a second Escape.
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div data-sheet className="absolute inset-x-2 inset-y-2 overflow-hidden rounded-2xl sm:inset-x-[3.4vw] sm:inset-y-[2.6svh]">
        <div data-paper className="absolute inset-0 bg-bone" />

        <div data-scroller data-lenis-prevent className="relative h-full overflow-y-auto overscroll-contain [scrollbar-width:none]">
          <div data-content className="gap-[4vw] px-4 pt-20 sm:grid sm:grid-cols-[1fr_50vw] sm:px-[3vw] sm:pt-[3vw]">
            <div className="sm:sticky sm:top-[3vw] sm:h-[calc(94.8svh-6vw)]">
              <div className="flex h-full flex-col">
                <h2
                  id={titleId}
                  data-detail
                  className="text-[13vw] leading-[0.88] font-semibold tracking-[-0.06em] text-balance sm:text-[length:min(5.6vw,11svh)]"
                >
                  {title}
                </h2>
                <p data-detail className="mt-6 max-w-[34ch] text-lg leading-snug font-medium tracking-[-0.03em] text-pretty sm:mt-[2vw] sm:text-[length:max(1.05rem,1.35vw)]">
                  {summary}
                </p>
                {shownLinks.length > 0 && (
                  <div data-detail className="mt-6 flex flex-wrap gap-1.5 sm:mt-[1.8vw]">
                    {shownLinks.map(({ label, href }, position) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex h-11 items-center gap-1.5 rounded-full border-2 px-4 text-sm font-semibold tracking-[-0.03em] transition-colors duration-200 ${position ? "border-ink hover:bg-ink hover:text-bone" : "border-vermilion bg-vermilion hover:border-ink hover:bg-ink hover:text-bone"}`}
                      >
                        {label}
                        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M6 18 18 6M8 6h10v10" />
                        </svg>
                      </a>
                    ))}
                  </div>
                )}
                <dl data-detail className="my-8 grid grid-cols-[5rem_1fr] gap-y-2 text-base leading-snug font-medium tracking-[-0.025em] sm:mt-auto sm:mb-0">
                  <dt className="text-stone">Year</dt>
                  <dd>{year}</dd>
                  <dt className="text-stone">Role</dt>
                  <dd>{role}</dd>
                </dl>
              </div>
            </div>

            <div>
              <div data-slot className="relative aspect-3/2 overflow-hidden rounded-[10px]">
                <ProjectPicture key={project.slug} picture={cover} project={index} image="cover" />
              </div>
              <div data-more>
                <ProjectStory project={project} />
                <div className="mt-14 sm:mt-[5.5vw]" />
                {images.map((picture, position) => (
                  <div key={`${project.slug}-${position}`} className="relative mt-3 aspect-3/2 overflow-hidden rounded-[10px] sm:mt-[1.2vw]">
                    <ProjectPicture picture={picture} project={index} image={position} />
                  </div>
                ))}
                <p className="mt-[16vw] mb-4 text-[9vw] leading-none font-semibold tracking-[-0.06em] sm:mt-[8vw] sm:mb-[1.4vw] sm:text-[3.4vw]">
                  Next: {next.title}
                </p>
              </div>
              <button
                type="button"
                data-next
                aria-label={`Next project: ${next.title}`}
                onClick={onNext}
                className="group relative mb-4 block aspect-3/2 w-full cursor-pointer overflow-hidden rounded-[10px] sm:mb-[3vw]"
              >
                <span className="absolute inset-0 block transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]">
                  <ProjectPicture key={next.slug} picture={next.cover} project={nextIndex} image="cover" />
                </span>
              </button>
            </div>
          </div>
        </div>

        <ScrollHint />
        <button
          type="button"
          data-detail
          aria-label="Close project"
          onClick={onClose}
          className="group absolute top-3 right-3 grid size-12 cursor-pointer place-items-center rounded-full bg-ink text-bone ring-2 ring-bone transition-colors duration-200 hover:bg-vermilion hover:text-ink sm:top-[1.2vw] sm:right-[1.2vw]"
        >
          <svg viewBox="0 0 24 24" className="size-5 transition-transform duration-500 ease-out-expo group-hover:rotate-90" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
