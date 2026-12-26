import { siGithub, siX } from "simple-icons";
import { site } from "./site";

export type Social = {
  label: string;
  href: string;
  /** Icon outline on a 24 by 24 grid. The robot hand shows it while the link is hovered. */
  icon: string;
};

const LINKEDIN =
  "M2 9h4.200v13H2zM4.100 2.200a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zM8.800 9h4v1.800c.7-1.200 2.200-2.100 4.200-2.100 3.900 0 5 2.400 5 6V22h-4.200v-6.600c0-1.700-.5-2.900-2.200-2.900-1.900 0-2.600 1.300-2.600 3.100V22H8.800z";
const ENVELOPE = "M2.600 4.500h18.800L12 12.200zM1.500 6.300 12 14.900l10.500-8.600v13.200h-21z";

/** Import this from server components only, like the tech stack: the icon package is large. */
export const socials: Social[] = [
  { label: "X", href: "https://x.com/its_adyraj", icon: siX.path },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aditya-raj-2630b6323/", icon: LINKEDIN },
  { label: "GitHub", href: "https://github.com/RajAditya7777", icon: siGithub.path },
  { label: "Email", href: `mailto:${site.email}`, icon: ENVELOPE },
];
