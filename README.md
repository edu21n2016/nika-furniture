# ANIKA Furniture & Wood Work — showroom website

A bilingual (English / Amharic) showroom for ANIKA's furniture and videos, built with React, Vite, Tailwind CSS and React Router.

## Run it

```bash
npm install
npm run dev            # website, admin, server and database: http://localhost:5173 and /admin
npm run build          # type-check + production build into dist/
npm run check:content  # translations, data references, wording
npm run images         # rebuild WebP images from media-src/
npm run wood           # rebuild the wood grain and wood logo
```


## Contact details

Phone, WhatsApp, Telegram, email, social links, address, map place and opening hours are in one file for every page: `src/config/site.ts`. Lines marked TODO are not confirmed yet. An empty `''` hides that link or line.
With a database (`npm run dev`, and later online) the admin page "Shop details" holds them instead.

## Fast on a slow line

- `index.html` shows the top bar and the first picture before the code arrives. It shares its CSS classes (`.hero…`) with `HeroSlider.tsx`: change both together.
- `src/intro.ts` is the wood dust that forms the logo: one second, once per visitor. `index.html` skips it on 2G, 3G, data saver and reduced motion, and it gives up if its two small pictures take longer than 1.5 seconds.
- The 3D films load last. Data saver, 2G and weak phones keep the pictures in `public/media/hero/` (the last image of each film; take new ones when a film changes).
- Each page is its own file (`PAGES` in `src/App.tsx` and in `vite.config.ts`).
- The fonts in `src/fonts/` hold only the letters the site uses, in weights 400 to 800.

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
npm run db:local   # new tables after an update; also puts back first pieces that were deleted
npm run dev        # everything together, http://localhost:5173 (makes the local database the first time)
npm test           # checks of the API and of orders that wait, with their own empty database
```

`npm run dev:sample` shows the first furniture of `mock.ts` without a database. A built site (`npm run build`) uses the API. Only the preview on Vercel, which has no database, is built with the furniture of `mock.ts` (`VITE_SAMPLE` in `vercel.json`). The JSON shapes are in `src/data/types.ts`.

Orders from the Contact page are saved in the `inquiries` table, and their photos in a private storage. To get a Telegram message for each order, put `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in `.dev.vars` (never in git).

### Spam

`worker/spam.ts` sets strange orders aside; it never refuses one. They wait in the admin under "Maybe spam", without a Telegram message, and one tap brings them back. The robot check is Cloudflare Turnstile (free). To turn it on, make a widget for the domain in the Cloudflare dashboard (mode: Managed), put its site key in `TURNSTILE_KEY` in `wrangler.jsonc`, build again, and set the secret with `npx wrangler secret put TURNSTILE_SECRET`. Without the keys there is no check, and everything else works. An order without the check (bad line, or it waited on the phone) is still taken, but such orders have their own daily limit, so robots cannot close the form for real customers.

## First fill of the online database

```bash
npm run db:online -- --try   # practice: the same steps in a throwaway database on this computer
npm run db:online -- --real  # once, when the online database exists
```

It makes the tables and puts in the first furniture, rooms, videos and shop details from `src/data/mock.ts` and `src/config/site.ts`. It stops when the online database already has content, so it cannot mix with the shop's work. The first photos and films are part of the website (`public/media/`): never delete or rename them there. Everything after that is added in the admin.

## Backup

```bash
npm run backup              # the online database
npm run backup -- --local   # the one on this computer
```

Each copy is a new file in `backups/`; old ones stay. It holds names and phone numbers of customers, so keep it private (it never goes into git). Photos and films are not in it. To put a copy back, make a new empty database and run `npx wrangler d1 execute <name> --remote --file backups/<file>.sql`. Cloudflare itself can also go back up to 7 days on the free plan.

## Translation

In the admin, a text written in English or Amharic is translated into the other language (`worker/translate.ts`, Cloudflare Workers AI, free up to a daily limit). A person's own words are never replaced unless they press the translate button. On your computer it uses the login of `npx wrangler login`. Online it needs `AI_ACCOUNT` (the account id) and the secret `AI_TOKEN` (an API token that may only use Workers AI). Without them, everything else still works.

## Link previews

When somebody shares a piece, `worker/preview.ts` puts its name, price and photo into the page, so Telegram and WhatsApp show them. This needs the real `SITE_URL` in `wrangler.jsonc`; build again after changing it.

## Hosting

One Cloudflare Worker serves the built site and the API (`wrangler.jsonc`). Before the first deploy: create the database and storage, put in the real `database_id` (leave `preview_database_id`, it belongs to the database on your computer), domain, `SITE_URL` and `FILES_URL`, and set the secrets with `wrangler secret put`. Safety headers for the pages are in `public/_headers`.

For every later update, in this order, because new code may need new tables:

```bash
npm run backup
npx wrangler d1 migrations apply anika --remote
npm run build
npx wrangler deploy
```
