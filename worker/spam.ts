// Keeps robots away from the order form without ever losing a real order: what looks wrong is set aside, not refused.
import type { Env } from './index'

/**
 * Asks Cloudflare Turnstile if the visitor is a person. Null: the check is not set up.
 * False can also be a real customer: on a bad line the check does not load, and an order that waited has none.
 */
export async function isPerson(env: Env, answer: string, address?: string): Promise<boolean | null> {
  if (!env.TURNSTILE_SECRET) return null
  if (!answer || answer.length > 2048) return false
  try {
    const response = await fetch(`${env.TURNSTILE_API ?? 'https://challenges.cloudflare.com'}/turnstile/v0/siteverify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: answer, remoteip: address }),
      signal: AbortSignal.timeout(5000),
    })
    return (await response.json<{ success?: boolean }>()).success === true
  } catch {
    console.error('the robot check could not be reached')
    return false
  }
}

const LINK = /(?:https?:\/\/|www\.)[^\s<>"]+|\b(?:[a-z0-9-]+\.)+(?:com|net|org|info|biz|ru|cn|xyz|top|shop|online|site|store|click|link|io|me)\b(?:\/[^\s<>"]*)?/gi
/** Places where customers find a picture of the furniture they want. */
const PICTURES = /^(?:[a-z0-9-]+\.)*(?:pinterest\.[a-z.]+|pin\.it|tiktok\.com|instagram\.com|facebook\.com|youtube\.com|youtu\.be)$/
const hostOf = (link: string) => link.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#:]/)[0]

/** `person` is the answer of isPerson(). `repeats`: how many orders of today have the same message. */
export function looksLikeSpam({ name, message }: { name: string; message: string }, person: boolean | null, repeats: number, ourSite: string) {
  const links = message.match(LINK) ?? []
  if (name.match(LINK) || /<a\s|\[(?:url|link)\b/i.test(message) || links.length > 5) return true
  if (person) return false
  return repeats >= 2 || links.some((link) => !PICTURES.test(hostOf(link)) && hostOf(link) !== hostOf(ourSite))
}
