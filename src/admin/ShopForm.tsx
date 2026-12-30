import { useState } from 'react'
import { useLanguage } from '../i18n'
import { DAYS, hoursInWords, WEEK } from '../lib/openHours'
import { getShop, saveShop, troubleOf, type Trouble } from './api'
import { useDraft } from './drafts'
import { DraftNote, OneSaveBar, showField } from './formParts'
import { Panel, TwoLanguages, useAdminText, Wrong } from './parts'
import type { ShopInput } from './types'
import { useLoad } from './useLoad'

const TIMES = Array.from({ length: 48 }, (_, index) => index / 2)
type Stored = ShopInput & { updatedAt: string }
const loadShop = async (): Promise<Stored> => {
  const shop = await getShop()
  return { ...shop, updatedAt: JSON.stringify(shop) }
}
const toForm = ({ updatedAt: _, ...shop }: Stored): ShopInput => shop
type TextField = 'phone' | 'whatsapp' | 'telegram' | 'email' | 'tiktok' | 'instagram' | 'facebook' | 'mapQuery'

export function ShopForm() {
  const { data, problem } = useLoad(loadShop)
  if (problem) return problem
  if (!data) return <div className="skeleton h-[60vh] rounded-[6px]" aria-hidden="true" />
  return <Fields start={data} />
}

function Fields({ start }: { start: Stored }) {
  const a = useAdminText()
  const { pick } = useLanguage()
  const { form, setForm, note, updatedAt, startOver, settle, meet } = useDraft('shop', start, toForm, toForm(start))
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const set = (change: Partial<ShopInput>) => {
    setForm((now) => ({ ...now, ...change }))
    setTrouble(null)
    setSaved(false)
  }
  const save = async () => {
    setSaving(true)
    setTrouble(null)
    try {
      await saveShop({ ...form, seen: updatedAt })
      // The server writes some things its own way, such as links.
      settle(await loadShop().catch(() => ({ ...form, updatedAt: JSON.stringify(form) })))
      setSaved(true)
    } catch (error) {
      const what = troubleOf(error)
      const newer = what === 'changed' ? await loadShop().catch(() => null) : null
      if (newer) meet(newer)
      setTrouble(what)
      showField({ phone: 'shop-phone', whatsapp: 'shop-whatsapp', telegram: 'shop-telegram', email: 'shop-email', social: 'shop-tiktok', address: 'shop-address-en', hours: 'shop-from' }[what as string])
    }
    setSaving(false)
  }
  const field = (name: TextField, label: string, type: 'tel' | 'email' | 'url' | 'text', example: string, hint?: string, wrong: Trouble = name as Trouble) => (
    <div>
      <label htmlFor={`shop-${name}`} className="mb-2 block font-semibold">
        {label}
      </label>
      <input id={`shop-${name}`} type={type} value={form[name]} onChange={(event) => set({ [name]: event.target.value })} placeholder={example} maxLength={300} aria-invalid={trouble === wrong} aria-describedby={hint ? `shop-${name}-hint` : undefined} className="field" />
      {hint && (
        <p id={`shop-${name}-hint`} className="mt-2 text-sm leading-relaxed text-ink-muted">
          {hint}
        </p>
      )}
      <Wrong>{trouble === wrong && wrong !== 'social' && a.trouble[wrong]}</Wrong>
    </div>
  )
  const time = (name: 'from' | 'to', label: string) => (
    <div>
      <label htmlFor={`shop-${name}`} className="mb-2 block font-semibold">
        {label}
      </label>
      <select id={`shop-${name}`} value={form[name]} onChange={(event) => set({ [name]: Number(event.target.value) })} aria-invalid={trouble === 'hours'} className="field">
        {[...new Set([...TIMES, form[name]])].sort((one, two) => one - two).map((value) => (
          <option key={value} value={value}>
            {pick(hoursInWords({ days: [], from: value, to: value }).fromLabel)}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <div>
      <h1 className="h-display text-2xl sm:text-4xl">{a.nav.shop}</h1>
      <p className="lead mb-5 mt-3 max-w-3xl">{a.shopLead}</p>
      <DraftNote
        note={note}
        onStartOver={() => {
          startOver()
          setTrouble(null)
        }}
      />
      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <div className="grid min-w-0 gap-4 sm:gap-5">
          <Panel title={a.reach} lead={a.emptyHidden}>
            <div className="mt-4 grid gap-6">
              {field('phone', a.phone, 'tel', '0911 000 000')}
              {field('whatsapp', 'WhatsApp', 'tel', '0911 000 000')}
              {field('telegram', 'Telegram', 'text', '@anikafurniture', a.telegramHint)}
              {field('email', a.email, 'email', 'name@example.com')}
            </div>
          </Panel>
          <Panel title={a.networks} lead={a.networksLead}>
            <Wrong>{trouble === 'social' && a.trouble.social}</Wrong>
            <div className="mt-4 grid gap-6">
              {field('tiktok', 'TikTok', 'url', 'https://www.tiktok.com/@…', undefined, 'social')}
              {field('instagram', 'Instagram', 'url', 'https://www.instagram.com/…', undefined, 'social')}
              {field('facebook', 'Facebook', 'url', 'https://www.facebook.com/…', undefined, 'social')}
            </div>
          </Panel>
        </div>
        <div className="grid min-w-0 gap-4 sm:gap-5">
          <Panel title={a.hours}>
            <fieldset className="mt-4">
              <legend className="mb-2 font-semibold">{a.openDays}</legend>
              <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
                {WEEK.map((day) => (
                  <label key={day} className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
                    <input type="checkbox" checked={form.days.includes(day)} onChange={(event) => set({ days: event.target.checked ? [...form.days, day] : form.days.filter((entry) => entry !== day) })} className="h-6 w-6 shrink-0 accent-brand" />
                    {pick(DAYS[day])}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {time('from', a.opens)}
              {time('to', a.closes)}
            </div>
            {form.days.length > 0 && form.from < form.to && <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">{a.hoursShown(pick(hoursInWords(form).hours))}</p>}
            <Wrong>{trouble === 'hours' && a.trouble.hours}</Wrong>
          </Panel>
          <Panel title={a.place}>
            <div className="mt-4 grid gap-6">
              <TwoLanguages id="shop-area" label={a.area} hint={a.areaHint} max={200} value={form.area} onChange={(area) => set({ area })} />
              <TwoLanguages id="shop-landmark" label={a.landmark} hint={a.landmarkHint} max={200} value={form.landmark} onChange={(landmark) => set({ landmark })} />
              <TwoLanguages id="shop-address" label={a.address} max={200} value={form.address} onChange={(address) => set({ address })} wrong={trouble === 'address' ? a.trouble.address : undefined} />
              {field('mapQuery', a.map, 'text', '9.0000, 38.0000', a.mapHint)}
            </div>
          </Panel>
        </div>
      </div>
      <OneSaveBar saving={saving} waiting={false} saved={saved} trouble={trouble && ['phone', 'whatsapp', 'telegram', 'email', 'social', 'address', 'hours'].includes(trouble) ? null : trouble} onSave={() => void save()} />
    </div>
  )
}
