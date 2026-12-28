import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { projectTitle, type Project } from "@/config/projects";

type Page = {
  /** Address of the page the projects open on top of. */
  path: string;
  /** Address of a project, without its slug. */
  base: string;
  title: string;
};

/**
 * The address decides which project is open, so links can be shared and Back works. Changes go
 * through the History API: the page underneath stays as it is.
 */
export function useProjectRoute(projects: Project[], { path, base, title }: Page) {
  const pathname = usePathname();
  const openedHere = useRef(false);
  const slug = pathname.startsWith(base) ? pathname.slice(base.length) : null;

  const open = useCallback((index: number) => {
    openedHere.current = true;
    window.history.pushState(null, "", `${base}${projects[index].slug}`);
  }, [projects, base]);

  const swap = useCallback((index: number) => {
    // Going back would return to where the first project was opened, not this one.
    openedHere.current = false;
    window.history.replaceState(null, "", `${base}${projects[index].slug}`);
  }, [projects, base]);

  const close = useCallback(() => {
    if (openedHere.current) window.history.back();
    else window.history.replaceState(null, "", path);
    openedHere.current = false;
  }, [path]);

  const index = projects.findIndex((project) => project.slug === slug);

  // The History API leaves the tab title alone.
  useEffect(() => {
    document.title = index < 0 ? title : projectTitle(projects[index]);
  }, [index, projects, title]);

  return { index, open, swap, close };
}
