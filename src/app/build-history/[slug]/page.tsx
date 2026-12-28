import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuildHistory } from "@/components/history";
import { projects, projectTitle } from "@/config/projects";

// Reached by typed or shared links; inside the site the page changes the address itself.
export const instant = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/build-history/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((entry) => entry.slug === slug);
  return project ? { title: projectTitle(project), description: project.summary } : {};
}

export default async function BuildRoute({ params }: PageProps<"/build-history/[slug]">) {
  const { slug } = await params;
  if (!projects.some((project) => project.slug === slug)) notFound();
  return <BuildHistory projects={projects} />;
}
