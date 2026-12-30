// The page of a piece, with its name, price and photo in the head. Telegram, WhatsApp and Facebook read only that
// when somebody shares a link; they do not run the website.
import { Hono } from 'hono'
import type { Product } from '../src/data/types'
import { priceNow } from '../src/lib/price'
import type { Env } from './index'
import { onePiece } from './site'

export const preview = new Hono<{ Bindings: Env }>()

preview.get('/showroom/*', async (c) => {
  // Asked for without the visitor's headers: "not changed" must not be the answer, because our page differs for each piece.
  const page = await c.env.ASSETS.fetch(new URL('/', c.req.url))
  const slug = c.req.path.slice('/showroom/'.length).replace(/\/$/, '')
  if (!slug) return page
  // The page must open even when the database does not answer.
  const answer = await onePiece(c, slug).catch((error) => {
    console.error('no link preview', error)
    return null
  })
  if (!answer) return page
  // The website shows its own "not found" page; the 404 tells search engines.
  if (!answer.ok) return new Response(page.body, { status: 404, headers: page.headers })
  return withPiece(page, await answer.json<Product>(), c.env.SITE_URL)
})

function withPiece(page: Response, piece: Product, siteUrl: string) {
  const price = priceNow(piece)
  // Both languages: nobody knows which one the person who gets the link reads.
  const name = [piece.name.en, piece.name.am].filter(Boolean).join(' · ')
  const about = [price && (piece.priceFrom ? `From ${price.toLocaleString('en-US')} Birr / ከ${price.toLocaleString('en-US')} ብር ጀምሮ` : `${price.toLocaleString('en-US')} Birr / ብር`), piece.summary.en || piece.summary.am].filter(Boolean).join(' · ')
  // The small photo: WhatsApp leaves out photos that are too heavy.
  const photo = piece.photos[0]
  const content: Record<string, string> = {
    'og:type': 'product',
    'og:title': name,
    'og:image': new URL(photo.srcSm ?? photo.src, siteUrl).href,
    ...(about && { description: about, 'og:description': about }),
  }
  const answer = new HTMLRewriter()
    .on('title', { element: (title) => void title.setInnerContent(`${name} — ANIKA`) })
    .on('meta', {
      element: (meta) => {
        const text = content[meta.getAttribute('property') ?? meta.getAttribute('name') ?? '']
        if (text) meta.setAttribute('content', text)
      },
    })
    .on('head', {
      element: (head) => {
        const address = new URL(`/showroom/${piece.slug}`, siteUrl).href
        head.append(`<meta property="og:url" content="${address}" /><link rel="canonical" href="${address}" />`, { html: true })
      },
    })
    .transform(page)
  // This number belongs to the page before the change.
  answer.headers.delete('ETag')
  return answer
}
