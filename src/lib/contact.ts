import type { SiteSettings } from '../data/types'

export type Channel = 'call' | 'telegram' | 'whatsapp' | 'email'

export const telLink = (site: SiteSettings) => `tel:${site.phone.tel}`

// Telegram writes the text in the chat box. Older versions of the app open the chat empty,
// so the caller also copies the message.
export const telegramLink = (site: SiteSettings, message: string) => `https://t.me/${site.telegram}?text=${encodeURIComponent(message)}`

export const whatsappLink = (site: SiteSettings, message: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`

export const emailLink = (site: SiteSettings, subject: string, body: string) =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

export const mapLink = (site: SiteSettings) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapQuery)}`

export const mapEmbed = (site: SiteSettings) => `https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&output=embed`

/** The ways to reach the shop that are filled in, from the ones asked for. */
export const openChannels = (site: SiteSettings, channels: Channel[]) =>
  channels.filter((channel) => channel === 'call' || Boolean(site[channel]))

/** Links that send a page to a friend, with the text and the address filled in. */
export const shareLinks = (text: string, url: string) => ({
  telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
})

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
