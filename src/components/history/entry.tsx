import { ProjectPicture } from "@/components/project/project-picture";
import type { Project } from "@/config/projects";

type EntryProps = { project: Project; index: number; count: number; href: string; onOpen: () => void };

/** Picture width on wide screens, in screen widths: later projects take up more room. */
const SMALLEST = 34;
const LARGEST = 48;

export function Entry({ project: { title, year, shift, cover }, index, count, href, onOpen }: EntryProps) {
  const width = SMALLEST + (LARGEST - SMALLEST) * (index / Math.max(count - 1, 1));
  const flipped = index % 2 === 1;

  return (
    <li data-entry>
      <a
        href={href}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          onOpen();
        }}
        style={{ "--columns": flipped ? `1fr 10vw ${width}vw` : `${width}vw 10vw 1fr` } as React.CSSProperties}
        className="group grid grid-cols-[13vw_1fr] items-center gap-y-5 outline-offset-8 sm:grid-cols-(--columns)"
      >
        <span data-band aria-hidden className="col-start-1 row-span-2 row-start-1 self-stretch sm:col-start-2 sm:row-span-1" />
        <span
          data-thumb
          className={`relative col-start-2 row-start-1 block aspect-3/2 overflow-hidden rounded-[10px] ${flipped ? "sm:col-start-3" : "sm:col-start-1"}`}
        >
          <span data-picture className="absolute inset-0 block">
            <span className="absolute inset-0 block transition-transform duration-1000 ease-out-expo group-hover:scale-[1.04]">
              <ProjectPicture picture={cover} project={index} image="cover" />
            </span>
          </span>
        </span>
        <span className={`col-start-2 row-start-2 block sm:row-start-1 ${flipped ? "sm:col-start-1" : "sm:col-start-3"}`}>
          <span data-line className="flex gap-3 text-base font-semibold tracking-[-0.03em] tabular-nums sm:text-[length:max(1rem,1.2vw)]">
            <span>Build {String(index + 1).padStart(2, "0")}</span>
            <span className="text-stone">{year}</span>
          </span>
          <span data-line className="mt-2 block text-[11vw] leading-[0.9] font-semibold tracking-[-0.06em] text-balance sm:mt-[1vw] sm:text-[4.4vw]">
            {title}
          </span>
          <span data-line className="mt-3 block max-w-[30ch] text-lg leading-snug font-medium tracking-[-0.025em] text-pretty text-stone sm:mt-[1.4vw] sm:text-[length:max(1.05rem,1.3vw)]">
            {shift}
          </span>
        </span>
      </a>
    </li>
  );
}
