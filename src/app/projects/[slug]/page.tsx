import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Home } from "@/components/home";
import { projects, projectTitle } from "@/config/projects";

// Reached by typed or shared links; inside the site the gallery changes the address itself.
export const instant = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((entry) => entry.slug === slug);
  return project ? { title: projectTitle(project), description: project.summary } : {};
}

export default async function ProjectRoute({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  if (!projects.some((project) => project.slug === slug)) notFound();
  return <Home />;
}
