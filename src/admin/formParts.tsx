// The parts that every form of the admin has: its top, its delete button and the two buttons at the bottom.
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Trash2 } from 'lucide-react'
import type { Trouble } from './api'
import { LogInAgain } from './LogInAgain'
import { DeleteSure, StatusMark, useAdminText, Wrong } from './parts'
import type { Status } from './types'
import { useTranslating } from './useTranslator'

export type Saving = Status | 'delete' | null

/** Tells that typed words came back, or that somebody else saved meanwhile. */
export function DraftNote({ note, onStartOver }: { note: 'restored' | 'changed' | null; onStartOver: () => void }) {
  const a = useAdminText()
  if (!note) return null
  return (
    <p role="status" className="mb-5 flex flex-wrap items-center gap-x-4 rounded-[6px] border-l-4 border-brand bg-card px-4 py-1.5 font-medium">
      <span className="py-2">{note === 'changed' ? a.changedNote : a.restored}</span>
      <button type="button" onClick={onStartOver} className="min-h-11 font-semibold text-accent underline underline-offset-4">
        {note === 'changed' ? a.takeNew : a.startOver}
      </button>
    </p>
  )
}

export function FormTop({ to, back, title, status, note, onStartOver }: { to: string; back: string; title: string; status?: Status; note: 'restored' | 'changed' | null; onStartOver: () => void }) {
  return (
    <>
      <Link to={to} className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-[15px] font-semibold text-ink-soft hover:text-accent">
        <ArrowLeft size={18} /> {back}
      </Link>
      <div className="mb-5 mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
        <h1 className="h-display text-2xl sm:text-4xl">{title}</h1>
        {status && <StatusMark status={status} />}
      </div>
      <DraftNote note={note} onStartOver={onStartOver} />
    </>
  )
}

/** Asks once more before it deletes. */
export function DeleteButton({ label, question, busy, onDelete }: { label: string; question: string; busy: boolean; onDelete: () => void }) {
  const [sure, setSure] = useState(false)
  return (
    <div className="px-1 py-2">
      {sure ? (
        <DeleteSure question={question} busy={busy} onDelete={onDelete} onCancel={() => setSure(false)} />
      ) : (
        <button type="button" onClick={() => setSure(true)} className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline-offset-4 hover:underline">
          <Trash2 size={18} /> {label}
        </button>
      )}
    </div>
  )
}

/** Saves at once, or as soon as the last text is translated: leaving a field to press Save starts its translation. */
function useSaveAfterWords<What>(onSave: (what: What) => void) {
  const translating = useTranslating()
  const [wanted, setWanted] = useState<{ what: What } | null>(null)
  useEffect(() => {
    if (!wanted || translating) return
    setWanted(null)
    onSave(wanted.what)
  }, [wanted, translating, onSave])
  const save = (what: What) => {
    // iPhones keep the cursor in the field when a button is tapped. Leaving it starts the translation of the last words.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    setWanted({ what })
  }
  return { wanted: wanted?.what, save }
}

/** Save as draft or publish. `waiting`: a photo or film is still going out. `shown`: troubles already written next to their field. */
export function SaveBar({ status, saving, waiting, trouble, shown, onSave }: { status: Status; saving: Saving; waiting: boolean; trouble: Trouble | null; shown: Trouble[]; onSave: (status: Status) => void }) {
  const a = useAdminText()
  const { wanted, save } = useSaveAfterWords(onSave)
  const words: Record<Status, ReactNode> = status === 'published' ? { draft: a.hideSave, published: a.save } : { draft: a.saveDraft, published: a.publish }
  return (
    <>
      {trouble === 'out' && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-night/70 p-4">
          <LogInAgain />
        </div>
      )}
      <div className="save-bar">
        <Wrong>{trouble && trouble !== 'out' && !shown.includes(trouble) && a.trouble[trouble]}</Wrong>
        {(['draft', 'published'] as const).map((next) => (
          <button key={next} type="button" disabled={waiting || Boolean(saving ?? wanted)} onClick={() => save(next)} title={waiting ? a.waitUpload : undefined} className={`btn ${next === 'draft' ? 'btn-outline' : 'btn-primary'}`}>
            {saving === next ? a.saving : wanted === next ? a.translating : words[next]}
          </button>
        ))}
      </div>
      <span className="sr-only" role="status">
        {waiting && a.waitUpload}
      </span>
    </>
  )
}

/** One Save button, for pages that are always on the site. */
export function OneSaveBar({ saving, waiting, saved = false, trouble, onSave }: { saving: boolean; waiting: boolean; saved?: boolean; trouble: Trouble | null; onSave: () => void }) {
  const a = useAdminText()
  const { wanted, save } = useSaveAfterWords<true>(onSave)
  return (
    <>
      {trouble === 'out' && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-night/70 p-4">
          <LogInAgain />
        </div>
      )}
      <div className="save-bar">
        <Wrong>{trouble && trouble !== 'out' && a.trouble[trouble]}</Wrong>
        {saved && (
          <p role="status" className="text-center font-semibold">
            {a.savedPublished}
          </p>
        )}
        <button type="button" disabled={waiting || saving || wanted} onClick={() => save(true)} title={waiting ? a.waitUpload : undefined} className="btn btn-primary">
          {saving ? a.saving : wanted ? a.translating : a.save}
        </button>
      </div>
    </>
  )
}

/** Brings the field with a problem into view. */
export function showField(id?: string) {
  const element = id ? document.getElementById(id) : null
  element?.focus({ preventScroll: true })
  element?.scrollIntoView({ block: 'center' })
}
