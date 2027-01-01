# Aditya Raj, portfolio

Next.js, React, Tailwind CSS, GSAP, Lenis and Three.js.

```bash
npm run dev
```

Live at https://itsadyraj.github.io. Every push to `main` is built and published by `.github/workflows/deploy.yml`.

## Structure

```
src/
  app/                  routes, layout, global theme tokens
  config/site.ts        name, tagline, email, call link, page links, showreel video
  config/projects.ts    projects in order, with everything their pages show
  config/history.ts     address and wording of the build history page
  config/socials.ts     social links in the footer, with their icons
  config/stack.ts       technologies in the tech stack section, in order
  config/roles.ts       name tags of the cursors in the hero
  config/tracks.ts      music, in playing order
  config/resume.ts      resume files, and the links on the page
  components/
    home.tsx            order of the sections
    canvas/             3D scenes, lighting, and the pass that swaps devices
      devices/          game console, pocket terminal, retro computer
    project/            page a project opens into: story, architecture diagram, addresses
    history/            build history: every project along one line
    layout/             preloader, header, page changes, fluid cursor, scroll thumb
      music/            site symbol that turns into sound bars, and the player it opens
      footer/           last screen: headline, links, call button
    providers/          smooth scroll, intro state
    sections/           hero, wordmark, showreel (film, play button, player), about, closing line
      projects/         dash opening and gallery of the major projects
      tech-stack/       written heading, card designs, and the places cards move between
  hooks/
  lib/                  GSAP setup, preloader shader, fluid solver, reel source, device screens
public/videos/          the showreel, one cut for laptops and one for phones
```

## The showreel

The film comes in two cuts in `public/videos/`: `showreel.mp4` (16:10, laptops) and `showreel-phone.mp4` (tall, phones). To change it, replace those files, or point `showreel` in `src/config/site.ts` at new ones. It plays muted on the page, starts when the section comes into view and pauses when it leaves. Hovering it shows a play button, and a click opens the film larger, from the start and with sound, with close and mute buttons. Visitors who prefer reduced motion see one still frame, at the second set in `showreel.still`.

## Add your projects

1. Put images or short videos in `public/projects/`. Covers look best at 3:2, about 1800 by 1200.
2. Fill in `src/config/projects.ts`. Each `src: null` shows placeholder artwork until you set a path.

The build history at `/build-history` shows them in the order you list them, first to latest. The home page shows only those with a `homePlace` number, in that order; two to four works best.

Empty parts (`problem: null`, `lessons: []`) are left out of the page, and links set to `null` hide their button. The architecture diagram is drawn from `rows` of boxes and the `flows` between them.

Every project has its own address, `/build-history/<slug>`, and those on the home page also have `/projects/<slug>`.

## Change the music

Put MP3 or M4A files in `public/music/` and list them in `src/config/tracks.ts`. Set `part` to loop only the best part of a song, for example `part: [62, 95]` for 1:02 to 1:35. Only use songs you have the rights to publish.

## Change the resume

Replace the PDF and its picture (about 2000px wide) in `public/resume/`. If links moved on the page, update their areas in `src/config/resume.ts`.
