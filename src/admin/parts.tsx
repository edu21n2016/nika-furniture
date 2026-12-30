import type { ReactNode } from 'react'
import { CircleAlert, Languages } from 'lucide-react'
import type { Localized } from '../data/types'
import { useLanguage } from '../i18n'
import type { Status } from './types'
import { adminText } from './text'
import { useTranslator } from './useTranslator'

export const useAdminText = () => adminText[useLanguage().lang]

/** One white sheet with a heading. */
export function Panel({ title, lead, children, className = '' }: { title?: string; lead?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[6px] border border-ink/10 bg-card p-4 sm:p-6 ${className}`}>
      {title && <h2 className="h-title text-lg sm:text-xl">{title}</h2>}
      {lead && <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">{lead}</p>}
      {children}
    </section>
  )
}

export const Wrong = ({ id, children }: { id?: string; children?: ReactNode }) =>
  children ? (
    <p id={id} role="alert" className="mt-2 flex items-start gap-2 text-[15px] font-medium leading-snug text-accent">
      <CircleAlert size={18} className="mt-px shrink-0" /> {children}
    </p>
  ) : null

export function StatusMark({ status }: { status: Status }) {
  const a = useAdminText()
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-ink-soft">
      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${status === 'published' ? 'bg-[#3c9a62]' : 'border-2 border-ink-muted'}`} />
      {a.status[status]}
    </span>
  )
}

export function DeleteSure({ question, busy, onDelete, onCancel }: { question: string; busy: boolean; onDelete: () => void; onCancel: () => void }) {
  const a = useAdminText()
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="w-full font-semibold sm:w-auto">{question}</p>
      <button type="button" disabled={busy} onClick={onDelete} className="btn btn-primary btn-sm">
        {a.deleteYes}
      </button>
      <button type="button" autoFocus onClick={onCancel} className="btn btn-outline btn-sm">
        {a.cancel}
      </button>
    </div>
  )
}

/** The same text in English and Amharic, side by side when there is room. Written in one, the other is translated by itself. */
export function TwoLanguages({ id, label, hint, value, onChange, long = false, max = 300, wrong }: { id: string; label: string; hint?: string; value: Localized; onChange: (value: Localized) => void; long?: boolean; max?: number; wrong?: string }) {
  const a = useAdminText()
  const { work, canFill, fill, undo, onType, onLeave } = useTranslator(value, onChange, max)
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['en', 'am'] as const).map((lang) => {
          const shared = {
            id: `${id}-${lang}`,
            lang,
            value: value[lang],
            maxLength: max,
            'aria-label': `${label}, ${lang === 'en' ? 'English' : 'አማርኛ'}`,
            'aria-invalid': Boolean(wrong),
            'aria-describedby': wrong ? `${id}-wrong` : undefined,
            onBlur: () => onLeave(lang),
            onChange: (event: { target: { value: string } }) => {
              onType(lang)
              onChange({ ...value, [lang]: event.target.value })
            },
          }
          return (
            <div key={lang} className="relative">
              <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3.5 z-10 text-xs font-bold text-ink-muted">
                {lang === 'en' ? 'EN' : 'አማ'}
              </span>
              {long ? <textarea {...shared} rows={4} className="field resize-y !pr-12" /> : <input {...shared} type="text" onKeyDown={(event) => event.key === 'Enter' && onLeave(lang)} className="field !pr-12" />}
            </div>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 text-sm">
        <span role="status" className={work && work.state !== 'done' ? 'py-2 font-medium text-ink' : work ? 'py-2 text-ink-muted' : 'sr-only'}>
          {work && { busy: a.translating, done: a.translated, failed: a.trouble.translator }[work.state]}
        </span>
        {work?.state === 'done' && work.before.trim() && (
          <button type="button" onClick={undo} className="min-h-11 font-semibold text-accent underline underline-offset-4">
            {a.undo}
          </button>
        )}
        {canFill && (
          <button type="button" onClick={() => fill(canFill)} className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline-offset-4 hover:underline">
            <Languages size={17} aria-hidden="true" /> {a.translateTo[canFill]}
          </button>
        )}
      </div>
      {hint && !wrong && <p className="mt-2 text-sm text-ink-muted">{hint}</p>}
      <Wrong id={`${id}-wrong`}>{wrong}</Wrong>
    </fieldset>
  )
}

/** Yes or no, as large as a finger. */
export function Tick({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 font-medium">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-6 w-6 shrink-0 accent-brand" />
      {label}
    </label>
  )
}
