import { site } from "./site";

type ProjectImage = {
  /** Path inside /public, image or .mp4/.webm. Leave null to show placeholder artwork. */
  src: string | null;
  alt: string;
};

type ArchitectureNode = {
  id: string;
  label: string;
  /** What it is or runs on, in a few words. */
  note?: string;
  /** Marks the heart of the system. */
  accent?: boolean;
};

export type Architecture = {
  /** Rows from top to bottom, one to three boxes each. */
  rows: ArchitectureNode[][];
  /** Lines between boxes, in the direction data moves. */
  flows: { from: string; to: string }[];
};

export type Project = {
  /** Used in the address: /projects/<slug> or /build-history/<slug>. */
  slug: string;
  title: string;
  summary: string;
  year: string;
  role: string;
  /** Position on the home page, from 1, or null to show it only in the build history. */
  homePlace: number | null;
  /** One line for the build history: what this project changed in how you build. */
  shift: string;
  /** Leave any of these null to hide its button. */
  links: { live: string | null; video: string | null; code: string | null };
  /** Shown in the lists and first on the project page. A 3:2 image or short video fits best. */
  cover: ProjectImage;
  /** Sections below hide themselves while empty. */
  problem: string | null;
  steps: string[];
  architecture: Architecture | null;
  challenges: { problem: string; solution: string }[];
  stack: string[];
  lessons: string[];
  images: ProjectImage[];
};

/** In the order they appear in the build history, first to latest. */
export const projects: Project[] = [
  {
    slug: "haven",
    title: "Haven",
    summary: "A dating app for one campus, where ten swipes a day make every choice count.",
    year: "2025–26",
    role: "Full-stack development",
    homePlace: 4,
    shift: "I learned that what an app refuses to do can be its best feature.",
    links: { live: "https://haven-murex-phi.vercel.app", video: null, code: "https://github.com/RajAditya7777/Haven" },
    cover: { src: "/projects/haven/cover.mp4", alt: "The Haven website, with its rippling hero photo, features and how it works" },
    problem:
      "Most dating apps are built for whole cities and endless swiping. On a campus that means strangers, spam and little reason to look twice. Students at NST and Rishihood University needed something smaller, where everyone is from the same place and each like means something.",
    steps: [
      "Sign up with a university email and build a profile with photos, course, year and interests.",
      "Explore one profile at a time, with ten swipes a day and filters for year, course and zodiac sign.",
      "Send one compliment a day, on the exact photo that caught your eye.",
      "When the other person accepts, it's a match, and only then do you see each other's Instagram.",
    ],
    architecture: {
      rows: [
        [{ id: "browser", label: "Browser", note: "Next.js app" }],
        [
          { id: "clerk", label: "Clerk", note: "Campus email only" },
          { id: "photos", label: "Cloudinary", note: "Profile photos" },
        ],
        [{ id: "actions", label: "Server actions", note: "Limits and privacy", accent: true }],
        [
          { id: "discovery", label: "Discovery", note: "Who you see next" },
          { id: "matching", label: "Matching", note: "Likes, compliments" },
        ],
        [{ id: "database", label: "PostgreSQL", note: "Through Prisma" }],
      ],
      flows: [
        { from: "browser", to: "clerk" },
        { from: "browser", to: "photos" },
        { from: "clerk", to: "actions" },
        { from: "actions", to: "discovery" },
        { from: "actions", to: "matching" },
        { from: "discovery", to: "database" },
        { from: "matching", to: "database" },
      ],
    },
    challenges: [
      {
        problem: "Server actions trusted the user ID sent by the browser.",
        solution: "Every action now takes the user from the signed-in session, so nobody can swipe, read or accept as someone else.",
      },
      {
        problem: "Instagram handles reached people who hadn't matched.",
        solution: "Handles are left out of the database query itself, and are only loaded for matches.",
      },
      {
        problem: "The first profile and the next ones followed different rules, so filters broke and photos went missing.",
        solution: "Both now share one query that applies the same filters and skips anyone already swiped, complimented or matched.",
      },
    ],
    stack: ["Next.js", "React", "PostgreSQL", "Prisma", "Clerk", "Cloudinary", "Three.js", "Zustand", "Tailwind CSS"],
    lessons: [
      "Privacy is decided in the query. If the server never sends it, no screen can leak it.",
      "Limits only work on the server. The daily count and the swipe are saved together, so one can't change without the other.",
      "Write a rule once. Two copies of the same query will slowly start to disagree.",
    ],
    images: [
      { src: "/projects/haven/explore.mp4", alt: "Browsing a sample profile in Haven, from photos to interests" },
      { src: "/projects/haven/leaderboard.webp", alt: "Haven's leaderboard of most-liked profiles, with sample data" },
      { src: "/projects/haven/features.webp", alt: "The features section of the Haven website" },
    ],
  },
  {
    slug: "credit-risk-engine",
    title: "Credit Risk Engine",
    summary: "A lending assistant that scores a borrower, checks the bank's rules and explains its decision.",
    year: "2026",
    role: "Frontend and AI workflow, in a team of four",
    homePlace: null,
    shift: "I learned that a score means little until someone can explain it.",
    links: { live: "https://gen-ai-2.vercel.app", video: null, code: "https://github.com/naveendhaterwal/AI-Powered-Credit-Risk-Engine" },
    cover: { src: "/projects/credit-risk/cover.mp4", alt: "The Credit Risk website, from its opening headline to a borrower form filled with sample data" },
    problem:
      "Most credit models give a lender one number. It doesn't say why the borrower is risky, which bank rule matters or what to do next. The person who signs the loan still has to work all of that out. We built a prototype that gives the reasons along with the score.",
    steps: [
      "Enter the borrower's income, credit score, current loans and the loan they want.",
      "Fixed bank rules run first. A credit score below 550, for example, is stopped before any model sees it.",
      "Three models score everyone else, and the lending policies that fit the case are looked up.",
      "AI agents weigh the score against the policies, then write a recommendation with its reasons.",
    ],
    architecture: {
      rows: [
        [{ id: "form", label: "Borrower form", note: "Next.js" }],
        [{ id: "workflow", label: "Workflow", note: "FastAPI, LangGraph", accent: true }],
        [
          { id: "rules", label: "Bank rules", note: "Always run first" },
          { id: "models", label: "Three models", note: "One weighted score" },
          { id: "policies", label: "Policy search", note: "Qdrant" },
        ],
        [{ id: "agents", label: "AI agents", note: "Llama 3 on Groq" }],
        [{ id: "report", label: "Report", note: "Decision and reasons" }],
      ],
      flows: [
        { from: "form", to: "workflow" },
        { from: "workflow", to: "rules" },
        { from: "workflow", to: "models" },
        { from: "workflow", to: "policies" },
        { from: "rules", to: "agents" },
        { from: "models", to: "agents" },
        { from: "policies", to: "agents" },
        { from: "agents", to: "report" },
      ],
    },
    challenges: [
      {
        problem: "The language model kept changing the shape of its answers.",
        solution: "Each prompt names the exact fields it wants. A clean-up step then unwraps, renames and fills in whatever still comes back wrong.",
      },
      {
        problem: "Nobody could see how a decision was reached.",
        solution: "Every step records what it received, what it returned, which model ran and how long it took. The results page shows it all as a timeline.",
      },
      {
        problem: "Three models can disagree about the same person.",
        solution: "The gap between the highest and lowest score is reported with the result. A wide gap lowers the confidence.",
      },
    ],
    stack: ["Next.js", "TypeScript", "FastAPI", "LangGraph", "scikit-learn", "Groq", "Qdrant", "Framer Motion", "Tailwind CSS"],
    lessons: [
      "Rules that can't bend belong in code. The model should only judge what is left.",
      "Agree on the shape of an AI answer before building a screen around it.",
      "Showing the steps earns more trust than showing a high score.",
    ],
    images: [
      { src: "/projects/credit-risk/hero.webp", alt: "The opening screen of the Credit Risk website" },
      { src: "/projects/credit-risk/form.webp", alt: "The borrower form, filled with the app's sample data" },
    ],
  },
  {
    slug: "cognote",
    title: "Cognote",
    summary: "An AI tutor that teaches you from your own PDFs and shows the page behind every answer.",
    year: "2025–Present",
    role: "Design and full-stack development",
    homePlace: 1,
    shift: "I stopped trusting a model's word and started asking it for the page number.",
    links: {
      live: "https://cognote-omega.vercel.app",
      video: "https://cognote-omega.vercel.app/film/cognote-1080.mp4",
      code: "https://github.com/RajAditya7777/Cognote",
    },
    cover: { src: "/projects/cognote/cover.mp4", alt: "The Cognote website, from its opening ring of light to its study tools" },
    problem:
      "You have a 400-page PDF, an exam and not enough time. A general chatbot will explain the topic, but not from your notes, and you can't tell where an answer came from. Then flashcards, mocks and planning all live in separate apps.",
    steps: [
      "Add a PDF. Its text is read in your browser and split into passages that each keep their page number. The file itself is never uploaded.",
      "Ask to be taught. Cognote finds the passages that fit, streams a lesson and numbers its sources. Click a number to open the exact page.",
      "Switch to voice and talk it through. It draws the diagram on a whiteboard while it explains.",
      "Get ready for the exam with a day-by-day plan, a timed mock marked point by point, and revision built from your mistakes.",
    ],
    architecture: {
      rows: [
        [{ id: "browser", label: "Browser", note: "Reads the PDF" }],
        [{ id: "api", label: "Next.js API", note: "Sign-in, streaming" }],
        [
          { id: "search", label: "Passage search", note: "Ranked in SQL" },
          { id: "tutor", label: "Tutor", note: "Teaches and marks", accent: true },
          { id: "router", label: "Model router", note: "Four models" },
        ],
        [
          { id: "database", label: "Neon Postgres", note: "Owned by the student" },
          { id: "groq", label: "Groq", note: "Quick answers" },
          { id: "gemini", label: "Gemini", note: "Lessons, voice" },
        ],
      ],
      flows: [
        { from: "browser", to: "api" },
        { from: "api", to: "tutor" },
        { from: "tutor", to: "search" },
        { from: "tutor", to: "router" },
        { from: "search", to: "database" },
        { from: "router", to: "groq" },
        { from: "router", to: "gemini" },
      ],
    },
    challenges: [
      {
        problem: "Free AI limits run out in the middle of studying.",
        solution: "A router tries four models in order of quality. One that hits its limit is skipped until it is free again, and long lessons go first to the model with the most room.",
      },
      {
        problem: "The AI gave marks for things the student never wrote.",
        solution: "Marking points are fixed before the exam starts. The model must quote the student's own words for each point, the code checks that quote, and the code adds up the marks.",
      },
      {
        problem: "Students bring their own database, so the server connects to an address someone else typed.",
        solution: "Only Neon addresses are accepted, and the connection is rebuilt from its parts. API keys are encrypted with AES-256-GCM and tied to one account.",
      },
    ],
    stack: ["Next.js", "React", "PostgreSQL", "Prisma", "Groq", "Gemini Live", "Three.js", "Tailwind CSS"],
    lessons: [
      "Let the model judge and let code count. Marks, dates and schedules are right every time when the AI never does the sums.",
      "Good retrieval doesn't always need a vector database. Ranking passages by rare words in plain SQL was enough to find the right page.",
      "Plan for the model to fail. A cut-off lesson is saved and can be continued, so a limit costs a pause and not the work.",
    ],
    images: [
      { src: "/projects/cognote/film.mp4", alt: "Cognote teaching a topic, opening its source page, clearing a doubt and drawing a diagram" },
      { src: "/projects/cognote/source.webp", alt: "An answer in Cognote next to the highlighted passage it came from" },
      { src: "/projects/cognote/upload.webp", alt: "The Cognote website showing a PDF being read on a phone" },
      { src: "/projects/cognote/tools.webp", alt: "The five ways Cognote helps you learn one PDF" },
    ],
  },
  {
    slug: "freight-mcp",
    title: "Freight MCP",
    summary: "Connects Claude to a freight company's shipments and invoices, so you can ask in plain words where the money went.",
    year: "2026",
    role: "Design, backend and blockchain development",
    homePlace: 3,
    shift: "I moved from AI that talks to AI that acts, with the backend holding the keys.",
    links: {
      live: "https://freight-mcp.vercel.app",
      video: null,
      code: "https://github.com/RajAditya7777/freight-mcp",
    },
    cover: { src: "/projects/freight-mcp/cover.mp4", alt: "The Freight MCP website, with containers named after its tools and an example conversation" },
    problem:
      "Freight forwarders lose money in small places: a carrier bills more than it quoted, a shipment is sold below cost, an invoice sits unpaid for weeks. The numbers exist, but they are spread over documents and tables that nobody has time to compare.",
    steps: [
      "Give Claude an invoice PDF. It reads the details and stores them through an MCP tool.",
      "Ask where you are losing money. The backend compares expected and actual costs, one currency at a time.",
      "Pick an unpaid invoice and compare three simulated financing offers.",
      "Approve one. The agreement and a test payment in Mock USDC are settled on Solana Devnet.",
    ],
    architecture: {
      rows: [
        [{ id: "claude", label: "Claude", note: "Understands and asks" }],
        [{ id: "mcp", label: "MCP server", note: "Eleven tools" }],
        [{ id: "backend", label: "Backend", note: "Checks every rule", accent: true }],
        [
          { id: "database", label: "PostgreSQL", note: "Shipments, invoices" },
          { id: "program", label: "Anchor program", note: "Financing record" },
          { id: "token", label: "Mock USDC", note: "Test payment" },
        ],
      ],
      flows: [
        { from: "claude", to: "mcp" },
        { from: "mcp", to: "backend" },
        { from: "backend", to: "database" },
        { from: "backend", to: "program" },
        { from: "program", to: "token" },
      ],
    },
    challenges: [
      {
        problem: "Requests sent at the same moment could pay the same advance twice.",
        solution: "Marking the record as funded and moving the money now happen in one Solana transaction. Neither can happen without the other, and a second attempt fails.",
      },
      {
        problem: "One shipment with mixed currencies stopped the whole money report.",
        solution: "That shipment is now set aside and flagged, while the rest are added up in separate totals for each currency.",
      },
      {
        problem: "An invoice can contain text that tries to give the AI orders.",
        solution: "Documents are treated as data and never as permission. Claude has no direct access to the database or wallet, and the backend checks every action.",
      },
    ],
    stack: ["MCP", "TypeScript", "Node.js", "Express", "PostgreSQL", "Prisma", "Solana", "Anchor", "React Three Fiber"],
    lessons: [
      "The model reasons and the backend authorizes. Keeping that line clear made every other decision easier.",
      "Moving money needs one step that either fully happens or doesn't happen at all. Two careful steps are still two chances to fail.",
      "Good tools have small jobs and clear names. That is what lets an AI choose the right one by itself.",
    ],
    images: [
      { src: "/projects/freight-mcp/hero.webp", alt: "The Freight MCP home page with its tower of containers" },
      { src: "/projects/freight-mcp/offers.webp", alt: "Claude comparing three simulated financing offers for an invoice" },
      { src: "/projects/freight-mcp/tools.webp", alt: "The list of tools Freight MCP gives Claude" },
    ],
  },
  {
    slug: "janus",
    title: "Janus",
    summary: "Jano, a 3D voice guide that lives on a freight finance website, walks visitors through it and books their demo.",
    year: "2026",
    role: "3D, voice AI and full-stack development",
    homePlace: 2,
    shift: "I learned to give an AI a body, a voice and very clear limits.",
    links: { live: null, video: null, code: "https://github.com/RajAditya7777/Janus" },
    cover: { src: "/projects/janus/cover.mp4", alt: "Jano, a 3D husky, greeting a visitor, walking through the Janus website and booking a demo" },
    problem:
      "Freight finance is hard to explain on a page. Visitors have to read, scroll and work out for themselves what the product does, and a chat box in the corner only adds more to read. I rebuilt the Janus website and gave it a guide who shows you around instead.",
    steps: [
      "Say \"Okay Jano\" and ask for anything, such as \"How does Janus work?\"",
      "Clear requests start a ready-made tour at once. Open questions go to a language model.",
      "Jano walks to the right part of the page, points at it and explains it out loud.",
      "Ask for a demo and it opens the calendar, then takes the day, time and details by voice.",
    ],
    architecture: {
      rows: [
        [{ id: "visitor", label: "Visitor", note: "Talks to the page" }],
        [{ id: "speech", label: "Speech to text", note: "Whisper or browser" }],
        [
          { id: "rules", label: "Rules planner", note: "Clear requests" },
          { id: "brain", label: "Orchestrator", note: "Plans each reply", accent: true },
          { id: "model", label: "Language model", note: "Open questions" },
        ],
        [
          { id: "freight", label: "Freight data", note: "Read only" },
          { id: "check", label: "Safety check", note: "Known targets only" },
        ],
        [
          { id: "voice", label: "Voice", note: "F5-TTS clone" },
          { id: "jano", label: "Jano", note: "Three.js guide" },
        ],
      ],
      flows: [
        { from: "visitor", to: "speech" },
        { from: "speech", to: "brain" },
        { from: "brain", to: "rules" },
        { from: "brain", to: "model" },
        { from: "brain", to: "freight" },
        { from: "brain", to: "check" },
        { from: "check", to: "voice" },
        { from: "check", to: "jano" },
      ],
    },
    challenges: [
      {
        problem: "An AI that can point at a live page could be talked into touching the wrong thing.",
        solution: "The model can only name elements from a fixed list, never a selector, link or code. Every reply is checked on the server and again in the browser.",
      },
      {
        problem: "Waiting several seconds for a model kills a spoken conversation.",
        solution: "Clear requests skip the model and are answered by rules. Repeated lines are cached, and the next lines of a tour are voiced in advance.",
      },
      {
        problem: "Speech recognition had never heard the name Jano, and wrote Jenna, Juno or Yano.",
        solution: "The wake word is matched by how it sounds and not how it is spelled. Priming Whisper with the product's own words cut errors on Indian English clips from 16.3% to 9.2%.",
      },
      {
        problem: "The feet slid, so the walk looked fake.",
        solution: "Legs move by distance travelled and not by time. Jano speeds up, brakes and changes from walk to trot to gallop.",
      },
    ],
    stack: ["Next.js", "TypeScript", "Three.js", "Whisper", "F5-TTS", "Zod", "Motion", "Tailwind CSS"],
    lessons: [
      "The fastest AI call is the one you don't make. Simple rules made it feel alive, and the model handles the rest.",
      "Safety belongs in the design and not in the prompt. A fixed list of what the AI may touch is easier to trust than any instruction.",
      "Voice is mostly edge cases: background talk, blocked sound, silence and names nobody has heard before.",
    ],
    images: [
      { src: "/projects/janus/explaining.webp", alt: "Jano explaining what Janus does on the home page" },
      { src: "/projects/janus/guiding.webp", alt: "Jano pointing at a step of the order-to-cash diagram" },
      { src: "/projects/janus/closeup.webp", alt: "A close-up of Jano, happy, with hearts around its head" },
    ],
  },
];

/** The home page shows only these, in their own order. Two to four works best. */
export const majorProjects = projects
  .filter(({ homePlace }) => homePlace !== null)
  .sort((a, b) => (a.homePlace ?? 0) - (b.homePlace ?? 0));

/** Browser tab title while a project is open. */
export const projectTitle = (project: Project) => `${project.title}, ${site.firstName} ${site.lastName}`;
