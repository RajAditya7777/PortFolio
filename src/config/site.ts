export const site = {
  firstName: "Aditya",
  lastName: "Raj",
  title: "Aditya Raj, developer",
  description: "Portfolio of Aditya Raj, developer.",
  tagline: "AI engineer. I\u00a0teach language models to hold down a real job.",
  about: {
    label: "Who I am",
    text: "Aditya Raj is an AI engineer who ships. I\u00a0build agents that do real work, and the full-stack products around\u00a0them.",
    /** A cut-out with a see-through background, 4:5. The head rises above the orange panel. */
    photo: { src: "/about/portrait.webp", alt: "Portrait of Aditya Raj, in glasses and a black shirt" },
  },
  /** The line that slides past just before the footer. */
  closingLine: "Want to know me better?",
  email: "aditya.raj88005@gmail.com",
  callUrl: "https://cal.com/adyraj",
  /** Meetings offered in the booking popup. Each needs a Cal.com event ending in e.g. /30min. */
  call: { username: "adyraj", minutes: [15, 30] },
  /** Header links, after the resume button. */
  nav: [
    { label: "Contact", href: "#contact" },
  ],
  /** Links to the sections, in the footer. */
  pages: [
    { label: "Projects", href: "/#projects" },
    { label: "Build history", href: "/build-history" },
    { label: "Tech stack", href: "/#stack" },
    { label: "About", href: "/#about" },
    { label: "Showreel", href: "/#showreel" },
  ],
  /** The film, cut twice: 16:10 for laptops and tall for phones. `still` is the second shown with reduced motion. */
  showreel: { src: "/videos/showreel.mp4", phoneSrc: "/videos/showreel-phone.mp4", still: 25.4 },
};
