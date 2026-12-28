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
| Phone, Telegram, WhatsApp, email, address, hours, socials | `src/config/site.ts` (items marked TODO are placeholders) |
| Interface text, English / Amharic | `src/i18n/en.ts`, `src/i18n/am.ts` |
| Placeholder products, rooms, videos, home page slides | `src/data/mock.ts` |
| Data shapes (the backend contract) | `src/data/types.ts` |
| Data loading / backend endpoints | `src/data/api.ts` |
| Design tokens (colours, fonts) | `tailwind.config.js`, `src/index.css` |

## Placeholder media

The photos in `public/media/` and the short clips in `public/media/video/` are placeholders made from the studio's sample images (the clips are slow pans over the photos). The admin replaces them with real photos and films.

## Database and API

The backend is a Cloudflare Worker (`worker/`) with a D1 database (`migrations/`). It all runs on your computer; no Cloudflare account is needed.

```bash
npm run db:local   # once: make the local database and fill it with the sample furniture
npm run dev:api    # terminal 1: the API, http://localhost:8787/api
npm run dev:db     # terminal 2: the site using the database, http://localhost:5174
npm run test:api   # API checks, with their own empty database
```

`npm run dev` still shows the sample data of `mock.ts` without a database. The JSON shapes are in `src/data/types.ts`.

## Hosting

It is a single-page app: every path must serve `index.html`. `public/_redirects` (Netlify) and `vercel.json` (Vercel) already do this.
