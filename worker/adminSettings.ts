// The shop's phone, address, hours and links, shown everywhere on the site.
import { Hono } from 'hono'
import type { ShopInput } from '../src/admin/types'
import { hoursInWords } from '../src/lib/openHours'
import { dialNumber } from '../src/lib/phone'
import { no, sent, textColumns, unchanged, type Setup } from './adminInput'
import type { Env } from './index'
import type { Row } from './shapes'
import { forget } from './site'

export const settings = new Hono<Setup>()

const NETWORKS = { tiktok: 'tiktok.com', instagram: 'instagram.com', facebook: 'facebook.com' }

async function readShop({ DB }: Env): Promise<ShopInput> {
  const row = (await DB.prepare('SELECT * FROM settings WHERE id = 1').first<Row>()) ?? {}
  const both = (field: string) => ({ en: row[`${field}_en`] ?? '', am: row[`${field}_am`] ?? '' })
  return {
    phone: row.phone ?? '',
    whatsapp: row.whatsapp ? `+${row.whatsapp}` : '',
    telegram: row.telegram ?? '',
    email: row.email ?? '',
    tiktok: row.tiktok ?? '',
    instagram: row.instagram ?? '',
    facebook: row.facebook ?? '',
    area: both('area'),
    landmark: both('landmark'),
    address: both('address'),
    mapQuery: row.map_query ?? '',
    days: String(row.open_days ?? '').split(',').filter(Boolean).map(Number),
    from: row.open_from ?? 8.5,
    to: row.open_to ?? 18.5,
  }
}

settings.get('/', async (c) => c.json(await readShop(c.env)))

/** '' for none, the link without its tracking part, or null when it leads somewhere else. */
function networkLink(value: unknown, host: string): string | null {
  if (value === '' || value === undefined) return ''
  if (typeof value !== 'string' || value.length > 300 || !URL.canParse(value)) return null
  const { protocol, hostname, pathname, search, username, port } = new URL(value)
  if (protocol !== 'https:' || username || port || (hostname !== host && !hostname.endsWith(`.${host}`)) || pathname.length < 2) return null
  // Some Facebook pages have only a number, after the question mark.
  return `https://${hostname}${pathname}${pathname === '/profile.php' ? search : ''}`
}

/** `seen`: the details as they were opened, in JSON. When they are different by now, somebody else changed them. */
settings.put('/', async (c) => {
  const input = await sent(c)
  const text = (name: string) => (typeof input[name] === 'string' ? input[name].trim() : '')
  const phone = text('phone')
  const tel = dialNumber(phone)
  if (!tel) return no(c, 'phone')
  const whatsapp = text('whatsapp') && dialNumber(text('whatsapp'))
  if (whatsapp === null) return no(c, 'whatsapp')
  const telegram = text('telegram').replace(/^(https:\/\/)?t\.me\//, '').replace(/^@/, '')
  if (telegram && !/^[a-zA-Z]\w{3,31}$/.test(telegram)) return no(c, 'telegram')
  const email = text('email')
  if (email && (email.length > 120 || !/^[^\s@?&]+@[^\s@?&]+\.[a-z]{2,}$/i.test(email))) return no(c, 'email')
  const links: Record<string, string> = {}
  for (const [name, host] of Object.entries(NETWORKS)) {
    const link = networkLink(input[name], host)
    if (link === null) return no(c, 'social')
    links[name] = link
  }
  const address = textColumns(input, { area: 200, landmark: 200, address: 200 })
  const mapQuery = text('mapQuery')
  if (!address || mapQuery.length > 200) return no(c, 'text')
  if (!address.address_en && !address.address_am) return no(c, 'address')
  const { days, from, to } = input
  const isTime = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 24 && Number.isInteger(value * 4)
  if (!Array.isArray(days) || !days.length || new Set(days).size !== days.length || !days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6) || !isTime(from) || !isTime(to) || from >= to) return no(c, 'hours')
  const old = await c.env.DB.prepare('SELECT * FROM settings WHERE id = 1').first<Row>()
  if (input.seen !== JSON.stringify(await readShop(c.env))) return no(c, 'changed', 409)
  const { hours, fromLabel } = hoursInWords({ days, from, to })

  const columns = {
    phone,
    phone_tel: tel,
    whatsapp: whatsapp.replace('+', ''),
    telegram,
    email,
    ...links,
    ...address,
    map_query: mapQuery,
    hours_en: hours.en,
    hours_am: hours.am,
    open_days: days.toSorted().join(','),
    open_from: from,
    open_to: to,
    open_label_en: fromLabel.en,
    open_label_am: fromLabel.am,
  }
  const names = Object.keys(columns)
  // It looks once more while writing, for two people who save at the same moment.
  const { meta } = await c.env.DB.prepare(`INSERT INTO settings (id, ${names.join(', ')}) VALUES (1, ${names.map((_, index) => `?${index + 1}`).join(', ')}) ON CONFLICT (id) DO UPDATE SET ${names.map((name) => `${name} = excluded.${name}`).join(', ')} WHERE ${unchanged(names.map((name) => `settings.${name}`), names.length + 1)}`)
    .bind(...Object.values(columns), ...names.map((name) => old?.[name] ?? null))
    .run()
  if (!meta.changes) return no(c, 'changed', 409)
  await forget(c)
  return c.json({ ok: true })
})
