// The shop's details. The database (settings) holds the live ones; these are used until they arrive.
// Components read them with useSite(). Items marked TODO are placeholders: replace them with ANIKA's real details.
import type { SiteSettings } from '../data/types'

export const site: SiteSettings & { name: string; fullName: string; url: string } = {
  name: 'ANIKA',
  fullName: 'ANIKA Furniture & Wood Work',
  /** TODO: the real domain once the site is live (used in shared product links). */
  url: typeof window !== 'undefined' ? window.location.origin : 'https://anikafurniture.com',
  /** TODO: the real number. This one cannot be called. */
  phone: {
    display: '000000',
    tel: '+000000',
  },
  /** WhatsApp number in international format, digits only. TODO: the real number. */
  whatsapp: '000000',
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
  },
  hours: {
    en: 'Monday – Saturday, 8:30 AM – 6:30 PM',
    am: 'ሰኞ – ቅዳሜ፣ ከጠዋቱ 2:30 – ምሽት 12:30',
  },
  /** The same hours for the "open now" sign: days (0 = Sunday) and times in hours, 18.5 = 6:30 PM. */
  openTimes: { days: [1, 2, 3, 4, 5, 6], from: 8.5, to: 18.5, fromLabel: { en: '8:30 AM', am: 'ከጠዋቱ 2:30' } },
  /** TODO: replace with the showroom's Google Maps search text or coordinates. */
  mapQuery: 'Addis Ababa, Ethiopia',
}
