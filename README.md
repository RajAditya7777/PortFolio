# Aditya Raj, portfolio

Next.js, React, Tailwind CSS, GSAP, Lenis and Three.js.

```bash
npm run dev
```

## Structure

```
src/
  app/                  routes, layout, global theme tokens
  config/site.ts        name, tagline, email, call link, page links, showreel video
  config/projects.ts    projects in the gallery, with their images and links
  config/socials.ts     social links in the footer, with their icons
  config/stack.ts       technologies in the tech stack section, in order
  config/roles.ts       name tags of the cursors in the hero
  config/tracks.ts      music, in playing order
  config/resume.ts      resume files, and the links on the page
  components/
    home.tsx            order of the sections
    canvas/             3D scenes, lighting, and the pass that swaps devices
      devices/          game console, pocket terminal, retro computer
    layout/             preloader, header, fluid cursor, scroll thumb
      music/            site symbol that turns into sound bars, and the player it opens
      footer/           last screen: headline, links, call button
    providers/          smooth scroll, intro state
    sections/           hero, wordmark, showreel, about, closing line
      projects/         dash opening, gallery, project page, addresses
      tech-stack/       written heading, card designs, and the places cards move between
  hooks/
  lib/                  GSAP setup, preloader shader, fluid solver, reel source, device screens
public/videos/          put the showreel here
```

## Add the showreel

1. Save the file as `public/videos/showreel.mp4`.
2. In `src/config/site.ts`, set `showreel.src` to `"/videos/showreel.mp4"`.

## Add your projects

1. Put images or short videos in `public/projects/`. Covers look best at 3:2, about 1800 by 1200.
2. Fill in `src/config/projects.ts`. Each `src: null` shows placeholder artwork until you set a path.

Every project has its own address, `/projects/<slug>`.

## Change the music

Put MP3 or M4A files in `public/music/` and list them in `src/config/tracks.ts`. Set `part` to loop only the best part of a song, for example `part: [62, 95]` for 1:02 to 1:35. Only use songs you have the rights to publish.

## Change the resume

Replace the PDF and its picture (about 2000px wide) in `public/resume/`. If links moved on the page, update their areas in `src/config/resume.ts`.
