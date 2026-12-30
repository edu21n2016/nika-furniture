# ANIKA Furniture & Wood Work — showroom website

A bilingual (English / Amharic) showroom for ANIKA's furniture and videos, built with React, Vite, Tailwind CSS and React Router.

## Run it

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # type-check + production build into dist/
npm run check:content  # translations, data references, wording
npm run images         # rebuild WebP images from media-src/
npm run wood           # rebuild the wood grain and wood logo
```

## Where things live

| What | File |
| --- | --- |
| Phone, Telegram, WhatsApp, email, address, hours, socials | the `settings` table; `src/config/site.ts` holds the first values (items marked TODO are placeholders) |
| Interface text, English / Amharic | `src/i18n/en.ts`, `src/i18n/am.ts` |
| First products, rooms, videos, home page slides | `src/data/mock.ts` |
| Data shapes (the backend contract) | `src/data/types.ts` |
| Data loading / backend endpoints | `src/data/api.ts` |
| Design tokens (colours, fonts) | `tailwind.config.js`, `src/index.css` |

## Photos and films

The shop's own photos are in `media-src/work/` (first pictures of the films in `media-src/work/posters/`); `npm run images` makes the small versions in `public/media/work/`. The films in `public/media/video/` are made small for phones: 720 px wide, H.264, about 1 Mbit/s. New photos and films are added in the admin.

## Database and API

The backend is a Cloudflare Worker (`worker/`) with a D1 database (`migrations/`). It all runs on your computer; no Cloudflare account is needed.

```bash
npm run db:local   # once: make the local database and fill it with the sample furniture
npm run dev:api    # terminal 1: the API, http://localhost:8787/api
npm run dev:db     # terminal 2: the site using the database, http://localhost:5174
npm test           # checks of the API and of orders that wait, with their own empty database
```

`npm run dev` still shows the sample data of `mock.ts` without a database. A built site (`npm run build`) uses the API. Only the preview on Vercel, which has no database, is built with the furniture of `mock.ts` (`VITE_SAMPLE` in `vercel.json`). The JSON shapes are in `src/data/types.ts`.

Orders from the Contact page are saved in the `inquiries` table, and their photos in a private storage. To get a Telegram message for each order, put `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in `.dev.vars` (never in git).

## Backup

```bash
npm run backup              # the online database
npm run backup -- --local   # the one on this computer
```

Each copy is a new file in `backups/`; old ones stay. It holds names and phone numbers of customers, so keep it private (it never goes into git). Photos and films are not in it. To put a copy back, make a new empty database and run `npx wrangler d1 execute <name> --remote --file backups/<file>.sql`. Cloudflare itself can also go back up to 7 days on the free plan.

## Link previews

When somebody shares a piece, `worker/preview.ts` puts its name, price and photo into the page, so Telegram and WhatsApp show them. This needs the real `SITE_URL` in `wrangler.jsonc`; build again after changing it.

## Hosting

One Cloudflare Worker serves the built site and the API (`wrangler.jsonc`). Before the first deploy: create the database and storage, put in the real database id, domain, `SITE_URL` and `FILES_URL`, and set the secrets with `wrangler secret put`. Safety headers for the pages are in `public/_headers`.
