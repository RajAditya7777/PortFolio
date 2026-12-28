import type { Metadata } from "next";
import { BuildHistory } from "@/components/history";
import { history } from "@/config/history";
import { projects } from "@/config/projects";

export const metadata: Metadata = { title: history.title, description: history.description };

export default function Page() {
  return <BuildHistory projects={projects} />;
}
