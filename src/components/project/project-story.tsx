import type { Project } from "@/config/projects";
import { ArchitectureDiagram } from "./architecture-diagram";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14 sm:mt-[5.5vw]">
      <h3 className="mb-5 text-[1.7rem] leading-none font-semibold tracking-[-0.05em] sm:mb-[1.8vw] sm:text-[length:max(1.7rem,2.5vw)]">{title}</h3>
      {children}
    </section>
  );
}

const body = "text-lg leading-snug font-medium tracking-[-0.025em] text-pretty sm:text-[length:max(1.1rem,1.35vw)]";
const row = "border-t border-ink/15 py-4 sm:py-[1.2vw]";

/** Everything worth telling about a project, in reading order. Empty parts are left out. */
export function ProjectStory({ project }: { project: Project }) {
  const { title, problem, steps, architecture, challenges, stack, lessons } = project;

  return (
    <>
      {problem && (
        <Section title="The problem">
          <p className={`${body} max-w-[46ch]`}>{problem}</p>
        </Section>
      )}
      {steps.length > 0 && (
        <Section title="How it works">
          <ol>
            {steps.map((step, index) => (
              <li key={step} className={`${row} ${body} grid grid-cols-[2.5rem_1fr] sm:grid-cols-[4vw_1fr]`}>
                <span aria-hidden className="text-stone tabular-nums">
                  {index + 1}
                </span>
                <span className="max-w-[42ch]">{step}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}
      {architecture && (
        <Section title="System architecture">
          <ArchitectureDiagram architecture={architecture} label={`System architecture of ${title}`} />
        </Section>
      )}
      {challenges.length > 0 && (
        <Section title="Engineering problems">
          <dl>
            {challenges.map(({ problem: issue, solution }) => (
              <div key={issue} className={`${row} ${body} gap-x-[2vw] sm:grid sm:grid-cols-2`}>
                <dt>{issue}</dt>
                <dd className="mt-1.5 text-stone sm:mt-0">{solution}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      {stack.length > 0 && (
        <Section title="Tech stack">
          <ul className="flex flex-wrap gap-1.5">
            {stack.map((name) => (
              <li key={name} className="grid h-10 place-items-center rounded-full border-2 border-ink px-4 text-sm font-semibold tracking-[-0.03em] sm:text-base">
                {name}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {lessons.length > 0 && (
        <Section title="What I learned">
          <ul>
            {lessons.map((lesson) => (
              <li key={lesson} className={`${row} ${body}`}>
                <span className="block max-w-[46ch]">{lesson}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
