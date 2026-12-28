import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Home } from "@/components/home";
import { history } from "@/config/history";
import { majorProjects, projects, projectTitle } from "@/config/projects";

// Reached by typed or shared links; inside the site the gallery changes the address itself.
export const instant = false;

export function generateStaticParams() {
  return majorProjects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((entry) => entry.slug === slug);
  return project ? { title: projectTitle(project), description: project.summary } : {};
}

export default async function ProjectRoute({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = projects.find((entry) => entry.slug === slug);
  if (!project) notFound();
  if (project.homePlace === null) redirect(`${history.path}/${slug}`);
  return <Home />;
}
