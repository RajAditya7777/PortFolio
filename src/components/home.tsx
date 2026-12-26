import { SiteFooter } from "@/components/layout/footer";
import { About } from "@/components/sections/about";
import { ClosingLine } from "@/components/sections/closing-line";
import { Hero } from "@/components/sections/hero";
import { Projects } from "@/components/sections/projects";
import { Showreel } from "@/components/sections/showreel";
import { TechStack } from "@/components/sections/tech-stack";
import { projects } from "@/config/projects";
import { socials } from "@/config/socials";
import { stack } from "@/config/stack";

/** The whole page. Project addresses render it too, with that project open on top. */
export function Home() {
  return (
    <>
      <main>
        <Hero />
        <Showreel />
        <About />
        {/* Held in place for one screen, while the projects slide over it. Links point at this
            wrapper, because the held section itself reports a moving position. */}
        <div id="stack" className="sm:h-[calc(max(100svh,36rem)+100svh)]">
          <div className="sm:sticky sm:top-0">
            <TechStack items={stack} />
          </div>
        </div>
        <div className="relative sm:-mt-[100svh]">
          <Projects projects={projects} />
        </div>
        <ClosingLine />
      </main>
      <SiteFooter socials={socials} />
    </>
  );
}
