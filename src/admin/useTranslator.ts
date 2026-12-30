// The shop writes in one language; the other one is filled in by the AI of the server (worker/translate.ts).
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import type { Lang, Localized } from '../data/types'
import { translate } from './api'

let working = 0
const listeners = new Set<() => void>()
const count = (change: number) => {
  working += change
  listeners.forEach((tell) => tell())
}
/** True while a text is being translated, so saving can wait for it. */
export const useTranslating = () =>
  useSyncExternalStore(
    (tell) => {
      listeners.add(tell)
      return () => listeners.delete(tell)
    },
    () => working > 0,
  )

const otherOf = (lang: Lang): Lang => (lang === 'en' ? 'am' : 'en')

/** The language of a text by its letters. Null without letters, like "300 × 110". */
function langOf(text: string): Lang | null {
  const amharic = text.match(/\p{Script=Ethiopic}/gu)?.length ?? 0
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0
  return amharic + latin === 0 ? null : amharic >= latin ? 'am' : 'en'
}

/** Sizes are the same in both languages, only "cm" is not. Null when there are other words, which need the AI. */
function sizeIn(into: Lang, text: string) {
  const rest = text.replace(/cm|ሴ\.?ሜ\.?|ሳ\.?ሜ\.?/gi, '')
  return /\p{L}{2}/u.test(rest) ? null : into === 'am' ? text.replace(/cm/gi, 'ሴ.ሜ') : text.replace(/[ሴሳ]\.?ሜ\.?/g, 'cm')
}

/** At most `max` letters, without half a word at the end. */
const fit = (text: string, max: number) => (text.length <= max ? text : text.slice(0, max + 1).replace(/\s+\S*$/, '').slice(0, max))

/** `into`: the language that is being filled, was filled or could not be. `before`: the words that were there. */
type Work = { state: 'busy' | 'done' | 'failed'; into: Lang; before: string } | null

export function useTranslator(value: Localized, onChange: (value: Localized) => void, max: number) {
  const [work, setWork] = useState<Work>(null)
  /** The language typed last, while the other one was written by a person: only the button may replace that. */
  const [typed, setTyped] = useState<Lang | null>(null)
  const latest = useRef({ value, onChange })
  useEffect(() => {
    latest.current = { value, onChange }
  })
  /** The last text that came from the AI, and what it was made from. */
  const made = useRef<{ into: Lang; text: string; from: string } | null>(null)
  const turn = useRef(0)
  /** The text that is on its way to the AI. */
  const asked = useRef('')
  useEffect(() => () => void (turn.current = -1), [])

  const run = async (from: Lang, now: Localized) => {
    const into = otherOf(from)
    const source = now[from].trim()
    const before = now[into]
    if (!source) return
    const mine = (turn.current += 1)
    asked.current = source
    count(1)
    setWork({ state: 'busy', into, before })
    try {
      const text = fit(sizeIn(into, source) ?? (await translate(source, into)).text, max)
      if (mine !== turn.current) return
      const { value: seen, onChange: change } = latest.current
      // Somebody typed meanwhile: their words count.
      if (seen[into] !== before || seen[from].trim() !== source) return setWork(null)
      made.current = { into, text, from: source }
      // Written into the form at once: saving may be waiting for it.
      flushSync(() => change({ ...seen, [into]: text }))
      setTyped(null)
      setWork({ state: 'done', into, before })
    } catch {
      if (mine === turn.current) setWork({ state: 'failed', into, before })
    } finally {
      if (mine === turn.current) asked.current = ''
      count(-1)
    }
  }

  return {
    work,
    /** The language that a button may fill. */
    canFill: work?.state === 'busy' ? null : !value.en.trim() !== !value.am.trim() ? (value.en.trim() ? 'am' : 'en') : typed && value[typed].trim() ? otherOf(typed) : null,
    fill: (into: Lang) => void run(otherOf(into), latest.current.value),
    undo: () => {
      if (!work) return
      made.current = null
      onChange({ ...value, [work.into]: work.before })
      setWork(null)
    },
    onType: (lang: Lang) => {
      setTyped(lang)
      // The note stays while the AI's own words are being corrected or the source is being changed, not longer.
      if (work?.state === 'done' && work.into === lang) setWork(null)
    },
    /** Someone is done with a field. */
    onLeave: (lang: Lang) => {
      let now = value
      const other = otherOf(lang)
      // Enter was pressed before leaving: its translation is already on the way.
      if (!now[lang].trim() || asked.current === now[lang].trim()) return
      // Amharic in the English field, or the other way round: put it in its own field.
      if (!now[other].trim() && langOf(now[lang]) === other) {
        now = { ...now, [other]: now[lang], [lang]: '' }
        onChange(now)
        return void run(other, now)
      }
      const own = made.current?.into === other && made.current.text === now[other]
      if (own ? made.current!.from !== now[lang].trim() : !now[other].trim()) void run(lang, now)
    },
  }
}
