# Changelog

All notable changes to this project are documented here.

## [Unreleased]

### Added
- Project scaffolded: Next.js 16, React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Radix base), Vitest, Playwright.
- Design tokens (Navy Violet, Warm Lanterns) and fonts (Inter, Literata).
- Database schema (Drizzle) with PGlite for local dev/tests and Neon for production.
- Admin sign-in: single admin, sign-up disabled, TOTP two-factor required, rate limiting (10 attempts/min), `npm run seed:admin`.
- Admin dashboard: overview counts and recent activity.
- Admin project manager: create, edit, metrics, publish/unpublish, delete with confirmation; expired sessions keep typed values.
- Public `/projects` list with category tabs and `/projects/[slug]` detail pages; drafts return 404.
- Content seed (`npm run seed:content`): 9 real projects (8 published, Plane Delays as draft) with real-test-set metrics only, and the profile.
- Media library: signed Cloudinary uploads (images up to 10 MB; CV PDF up to 5 MB), server-side re-check of every asset, required alt text, "Used in N places" protection on delete, replace in place.
- Projects: cover, architecture image and gallery from the media library; drag or keyboard ordering.
- Journal: Tiptap editor (Markdown paste, images, callouts), 10-second draft autosave, private preview, publish now or schedule, safe rendering (no raw HTML).
- Journey: chapters with illustration, lantern position on the journey map (click or arrow keys), reading order.
- Experience timeline (7 types, month dates) and skills grouped by area, each linked to the projects that prove it (no levels or percentages).
- Messages inbox (plain-text bodies, read/unread, unread badge in the sidebar) and Extras (Secret Journal, watchlist, learning now, the star-code snippet).
- Settings: search and sharing, menu, footer, availability pill, message emails, room labels, journey map image.
- Overview quick links (new project, post, chapter; messages).
- Profile: name, headline, about, career goals, availability, preferred roles, public contact email (optional), social links (https only) and the CV as a PDF from the media library.
- Seed: experience and achievements from the brand profile, evidence-backed skills, and the 12 journey chapters as title-only drafts.
