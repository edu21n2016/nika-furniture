// Every contact detail on the site comes from this one file.
// Items marked TODO are placeholders: replace them with ANIKA's real details.
import type { Localized } from '../data/types'

export const site = {
  name: 'ANIKA',
  fullName: 'ANIKA Furniture & Wood Work',
  /** TODO: the real domain once the site is live (used in shared product links). */
  url: typeof window !== 'undefined' ? window.location.origin : 'https://anikafurniture.com',
  phone: {
    display: '0921 559 767',
    tel: '+251921559767',
  },
  /** WhatsApp number in international format, digits only. TODO: confirm. */
  whatsapp: '251921559767',
  /** Telegram username without @. TODO: real username. */
  telegram: 'anikafurniture',
  /** TODO: real email address. */
  email: 'hello@anikafurniture.com',
  socials: {
    /** TODO: confirm handles. */
    tiktok: 'https://www.tiktok.com/@anikafurniture',
    instagram: 'https://www.instagram.com/anikafurniture',
    facebook: 'https://www.facebook.com/anikafurniture',
  },
  /** TODO: exact showroom address. */
  address: {
    en: 'Addis Ababa, Ethiopia',
    am: 'አዲስ አበባ፣ ኢትዮጵያ',
  } satisfies Localized,
  hours: {
    en: 'Monday – Saturday, 8:30 AM – 6:30 PM',
    am: 'ሰኞ – ቅዳሜ፣ ከጠዋቱ 2:30 – ምሽት 12:30',
  } satisfies Localized,
  /** The same hours for the "open now" sign: days (0 = Sunday) and times in hours, 18.5 = 6:30 PM. */
  openTimes: { days: [1, 2, 3, 4, 5, 6], from: 8.5, to: 18.5, fromLabel: { en: '8:30 AM', am: 'ከጠዋቱ 2:30' } satisfies Localized },
  /** TODO: replace with the showroom's Google Maps search text or coordinates. */
  mapQuery: 'Addis Ababa, Ethiopia',
}

export const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapQuery)}`
export const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&output=embed`
