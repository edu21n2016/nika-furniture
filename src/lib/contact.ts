import { site } from '../config/site'

export type Channel = 'call' | 'telegram' | 'whatsapp' | 'email'

export const telLink = () => `tel:${site.phone.tel}`

// Telegram does not support pre-filled text when opening a chat with a person, so
// the caller copies the message to the clipboard before opening this link.
export const telegramLink = () => `https://t.me/${site.telegram}`

export const whatsappLink = (message: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`

export const emailLink = (subject: string, body: string) =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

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
