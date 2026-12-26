type Showreel = {
  /** Path inside /public, e.g. "/videos/showreel.mp4". Leave null to show the placeholder. */
  src: string | null;
};

export const site = {
  firstName: "Aditya",
  lastName: "Raj",
  title: "Aditya Raj, developer",
  description: "Portfolio of Aditya Raj, developer.",
  tagline: "AI engineer. I\u00a0teach language models to hold down a real job.",
  about: {
    label: "Who I am",
    text: "Aditya Raj is an AI engineer who ships. I build agents that do real work, and the full-stack products around them.",
  },
  /** The line that slides past just before the footer. */
  closingLine: "Want to know me better?",
  email: "aditya.raj88005@gmail.com",
  callUrl: "https://cal.com/adyraj",
  /** Header links, after the resume button. */
  nav: [
    { label: "Contact", href: "#contact" },
  ],
  /** Links to the sections, in the footer. */
  pages: [
    { label: "Projects", href: "#projects" },
    { label: "Tech stack", href: "#stack" },
    { label: "About", href: "#about" },
    { label: "Showreel", href: "#showreel" },
  ],
  showreel: { src: null } as Showreel,
};
