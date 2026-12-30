// The shop's contact details, in this one file for every page: phone, WhatsApp, Telegram, email, social links, address, map, hours.
// Items marked TODO are not confirmed: replace them with ANIKA's real details. An empty '' hides that link or line.
// Once the site has its database, the admin page "Shop details" holds the live ones and these are only used until they arrive.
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
  /** Telegram username without @. TODO: not confirmed, it may belong to somebody else. */
  telegram: 'anikafurniture',
  /** TODO: not confirmed. */
  email: 'hello@anikafurniture.com',
  socials: {
    /** TODO: not confirmed, they may belong to somebody else. */
    tiktok: 'https://www.tiktok.com/@anikafurniture',
    instagram: 'https://www.instagram.com/anikafurniture',
    facebook: 'https://www.facebook.com/anikafurniture',
  },
  /** TODO: the area (for example the sub-city or street) and a landmark people know. Empty parts are not shown. */
  address: {
    area: { en: '', am: '' },
    landmark: { en: '', am: '' },
    city: { en: 'Addis Ababa, Ethiopia', am: 'አዲስ አበባ፣ ኢትዮጵያ' },
  },
  hours: {
    en: 'Monday – Saturday, 8:30 AM – 6:30 PM',
    am: 'ሰኞ – ቅዳሜ፣ ከጠዋቱ 2:30 – ምሽት 12:30',
  },
  /** The same hours for the "open now" sign: days (0 = Sunday) and times in hours, 18.5 = 6:30 PM. */
  openTimes: { days: [1, 2, 3, 4, 5, 6], from: 8.5, to: 18.5, fromLabel: { en: '8:30 AM', am: 'ከጠዋቱ 2:30' } },
  /**
   * TODO: the exact place of the showroom. In Google Maps, press long on the shop and copy the two numbers here,
   * for example '9.0000, 38.0000'. While it is empty, the map looks for the address above.
   */
  mapQuery: '',
}
