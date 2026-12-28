import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import type { Localized } from '../data/types'
import { useLanguage } from '../i18n'
import type { Status } from './types'
import { adminText } from './text'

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

/** The same text in English and Amharic, side by side when there is room. */
export function TwoLanguages({ id, label, hint, value, onChange, long = false, max = 300, wrong, onLeave }: { id: string; label: string; hint?: string; value: Localized; onChange: (value: Localized) => void; long?: boolean; max?: number; wrong?: string; onLeave?: () => void }) {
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
            onBlur: onLeave,
            onChange: (event: { target: { value: string } }) => onChange({ ...value, [lang]: event.target.value }),
          }
          return (
            <div key={lang} className="relative">
              <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3.5 z-10 text-xs font-bold text-ink-muted">
                {lang === 'en' ? 'EN' : 'አማ'}
              </span>
              {long ? <textarea {...shared} rows={4} className="field resize-y !pr-12" /> : <input {...shared} type="text" className="field !pr-12" />}
            </div>
          )
        })}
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
