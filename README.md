<div align="center">

<img src=".github/room.jpg" alt="Illustration of Ahmed at his desk at night, with a glowing Life Journey map on the wall" width="640">

# Ahmed Khaled · Portfolio

**Junior AI Engineer** · *Better than I was yesterday.*

[Visit the site](https://ahmedkhaled-ai.vercel.app)

</div>

## What is this?

My portfolio, built as a small illustrated story. You start in my room, scroll through my journey one lantern at a time, then reach my projects and a way to say hi. Behind it is a private dashboard where I update everything without touching code.

## Why I made it

- I wanted a recruiter to find my projects and contact details in seconds.
- I also wanted them to see the person behind the CV, which a template can't show.
- I wanted to keep it up to date myself, on free hosting.

## Yes, it's vibe coded

I built this with AI, and I'm happy to say so. **Claude Code wrote the code.** I brought the idea, the story and the content, chose between the options, tried each version and sent back what didn't feel right. The room is an AI-generated illustration.

Vibe coded doesn't mean unchecked: there was a written design before any code, and unit and browser tests cover the main features.

## How it was made

1. **Discovery:** who I am, who the site is for, and what it must never exaggerate.
2. **Design:** compared a few concepts and palettes, then wrote one design document.
3. **Foundation:** database, secure sign-in and tests.
4. **Dashboard:** projects, journey, journal, photos, skills and messages.
5. **Public site:** every page, fed by the dashboard.
6. **The room:** the scrolling intro, clickable objects and a few hidden surprises.
7. **Launch:** live database, image hosting and deployment.

## Design system: "Navy Lanterns"

A calm night, where every milestone is a lantern I lit.

| Colour | Hex | Used for |
|---|---|---|
| Night | `#0b1030` `#151c4a` `#232a63` | Backgrounds, cards and borders |
| Periwinkle | `#8e97e6` | Lines and secondary accents |
| Mist | `#d7dafa` | Body text |
| Lantern | `#ffc37a` | Main buttons, my role, lit lanterns |
| Paper and ink | `#f3ead8` `#2a2440` | Storybook pages |

- **Type:** Inter for the interface, Literata for stories.
- **Motion:** slow and soft. It respects your reduced-motion setting, and the desk lamp turns on a calm mode.
- **Scroll first:** you never have to click to follow the story.

## Tools, and why

| Tool | Why |
|---|---|
| Next.js, React, TypeScript | The site and the dashboard in one app, with type checking |
| Tailwind CSS, shadcn/ui | Consistent styling on top of accessible components |
| Neon Postgres, Drizzle | A free hosted database, with typed queries |
| Better Auth | Dashboard sign-in with two-step verification |
| Cloudinary | Stores and resizes images |
| Tiptap | A comfortable editor for writing posts |
| Zod | Checks data before it is saved |
| Vitest, Playwright | Test the logic, and the site in a real browser |
| Vercel | Free hosting |

<details>
<summary><b>Run it locally</b></summary>

You need Node 22 or newer. No cloud accounts are needed.

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and set:
   - `DATABASE_URL=pglite://./.data/dev`
   - `MEDIA_STORAGE=fake`
   - `BETTER_AUTH_URL=http://localhost:3000`
   - `BETTER_AUTH_SECRET` to any random text of 32 characters or more
   - `ADMIN_EMAIL` and `ADMIN_NAME` to your own
3. Create the database: `mkdir .data`, then `npm run db:migrate` and `npm run seed:content`.
4. Create your admin account: `npm run seed:admin`.
5. Run `npm run dev` and open http://localhost:3000. The dashboard is at `/admin`.

Run the tests with `npm test` and `npm run test:e2e`.

</details>

---

The story, photos and illustrations are personal, so please don't reuse them.
