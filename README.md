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

## Connecting the Python backend

Set `VITE_API_URL` (see `.env.example`). The site will then load everything from the backend instead of `mock.ts`. The endpoints and JSON shapes are listed at the top of `src/data/api.ts` and in `src/data/types.ts`. Until then, the inquiry form hands the message to WhatsApp / Telegram / email.

## Hosting

It is a single-page app: every path must serve `index.html`. `public/_redirects` (Netlify) and `vercel.json` (Vercel) already do this.
