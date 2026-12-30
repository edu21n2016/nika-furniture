// Writes the opening hours in words, so the text on the site and the "open now" sign always say the same.
import type { Localized, SiteSettings } from '../data/types'

/** 0 = Sunday, as in the database. */
export const DAYS: Localized[] = [
  { en: 'Sunday', am: 'እሑድ' },
  { en: 'Monday', am: 'ሰኞ' },
  { en: 'Tuesday', am: 'ማክሰኞ' },
  { en: 'Wednesday', am: 'ረቡዕ' },
  { en: 'Thursday', am: 'ሐሙስ' },
  { en: 'Friday', am: 'ዓርብ' },
  { en: 'Saturday', am: 'ቅዳሜ' },
]
/** The week as people here read it. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0]

const minutes = (time: number) => String(Math.round((time % 1) * 60)).padStart(2, '0')
const english = (time: number) => `${Math.floor(time) % 12 || 12}:${minutes(time)} ${time % 24 < 12 ? 'AM' : 'PM'}`
/** The Ethiopian clock starts at six in the morning: 8:30 AM is 2:30. */
const ethiopian = (time: number) => `${(Math.floor(time) + 6) % 12 || 12}:${minutes(time)}`
const part = (time: number) => (time < 6 || time >= 24 ? 3 : time < 12 ? 0 : time < 18 ? 1 : 2)
const FROM = ['ከጠዋቱ', 'ከቀኑ', 'ከምሽቱ', 'ከሌሊቱ']
const TO = ['ጠዋት', 'ቀን', 'ምሽት', 'ሌሊት']

/** A time of the day in both languages: 8:30 AM, ከጠዋቱ 2:30. */
export const timeInWords = (time: number): Localized => ({ en: english(time), am: `${FROM[part(time)]} ${ethiopian(time)}` })

export function hoursInWords({ days, from, to }: Pick<SiteSettings['openTimes'], 'days' | 'from' | 'to'>): { hours: Localized; fromLabel: Localized } {
  const places = WEEK.flatMap((day, place) => (days.includes(day) ? [place] : []))
  const names = places.map((place) => DAYS[WEEK[place]])
  const inOneRow = places.length > 2 && places.at(-1)! - places[0] === places.length - 1
  const say = (lang: 'en' | 'am', every: string, comma: string) =>
    names.length === 7 ? every : inOneRow ? `${names[0][lang]} – ${names.at(-1)![lang]}` : names.map((name) => name[lang]).join(comma)
  const fromLabel = timeInWords(from)
  return {
    hours: { en: `${say('en', 'Every day', ', ')}, ${fromLabel.en} – ${english(to)}`, am: `${say('am', 'በየቀኑ', '፣ ')}፣ ${fromLabel.am} – ${TO[part(to)]} ${ethiopian(to)}` },
    fromLabel,
  }
}
