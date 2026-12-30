// What is being typed stays on the phone until it is saved: phones often close a page while the camera is open.
import { useEffect, useRef, useState } from 'react'

// Counted from the first change, because photos that nothing uses are thrown away a week after they were added (worker/cleaning.ts).
const KEEP_FOR = 3 * 24 * 60 * 60 * 1000
const KEY = 'anika-draft-'

/** `updatedAt`: the version that was being changed. `at`: when the typing began. */
type Draft<Form> = { form: Form; updatedAt: string; at: number; clientId: string }

function readDraft<Form>(name: string): Draft<Form> | null {
  try {
    const draft: Draft<Form> | null = JSON.parse(window.localStorage.getItem(KEY + name) ?? 'null')
    return draft && Date.now() - draft.at < KEEP_FOR ? draft : null
  } catch {
    return null
  }
}

function keepDraft<Form>(name: string, draft: Draft<Form> | null) {
  try {
    if (draft) window.localStorage.setItem(KEY + name, JSON.stringify(draft))
    else window.localStorage.removeItem(KEY + name)
  } catch {
    // Storage can be blocked; saving still works.
  }
}

/** A note about a customer that is not saved yet, and the note that was there when the typing began. Kept only until this tab is closed. */
export type TypedNote = { text: string; seen: string }
export function readNote(order: number): TypedNote | null {
  try {
    return JSON.parse(window.sessionStorage.getItem(`${KEY}note-${order}`) ?? 'null')
  } catch {
    return null
  }
}
export function keepNote(order: number, note: TypedNote | null) {
  try {
    if (note) window.sessionStorage.setItem(`${KEY}note-${order}`, JSON.stringify(note))
    else window.sessionStorage.removeItem(`${KEY}note-${order}`)
  } catch {
    // Storage can be blocked; saving still works.
  }
}

/** Whether something typed waits on this phone. */
export function hasDrafts() {
  try {
    return [window.localStorage, window.sessionStorage].some((storage) => Object.keys(storage).some((key) => key.startsWith(KEY)))
  } catch {
    return false
  }
}

/** After logging out, the next person on this phone finds nothing. */
export function forgetDrafts() {
  try {
    for (const key of Object.keys(window.localStorage)) if (key.startsWith(KEY)) window.localStorage.removeItem(key)
    for (const key of Object.keys(window.sessionStorage)) if (key.startsWith(KEY)) window.sessionStorage.removeItem(key)
  } catch {
    // Nothing was kept.
  }
}

/** The fields of a form that survive a closed page. `opened` is what the server has, or null for something new. */
export function useDraft<Stored extends { updatedAt: string }, Form>(name: string, opened: Stored | null, toForm: (stored: Stored) => Form, empty: Form) {
  /** Newer than `opened` when somebody else changed it meanwhile. */
  const [stored, setStored] = useState(opened)
  const start = stored ? toForm(stored) : empty
  const updatedAt = stored?.updatedAt ?? ''
  const [kept] = useState(() => readDraft<Form>(name))
  const [mark, setMark] = useState(() => ({ at: kept?.at ?? Date.now(), clientId: kept?.clientId ?? crypto.randomUUID() }))
  const [form, setForm] = useState<Form>(() => (kept ? { ...empty, ...kept.form } : start))
  const [note, setNote] = useState<'restored' | 'changed' | null>(kept && (kept.updatedAt === updatedAt ? 'restored' : 'changed'))

  // Not on the first showing: something that was only looked at has nothing to keep.
  const first = useRef(form)
  useEffect(() => {
    if (form !== first.current) keepDraft(name, { form, updatedAt, ...mark })
  }, [form, name, updatedAt, mark])

  return {
    stored,
    form,
    setForm,
    note,
    updatedAt,
    clientId: mark.clientId,
    startOver: () => {
      first.current = start
      setForm(start)
      keepDraft(name, null)
      setNote(null)
      // Something new from here on, also for the server.
      setMark({ at: Date.now(), clientId: crypto.randomUUID() })
    },
    /** Saved or deleted: nothing to keep any more. */
    done: () => keepDraft(name, null),
    /** Saved, and the page stays open. What was typed while it was being saved is kept. */
    settle: (newer: Stored) => {
      const next = toForm(newer)
      first.current = next
      setStored(newer)
      setForm((now) => (now === form ? next : now))
      setNote(null)
      setMark({ at: Date.now(), clientId: crypto.randomUUID() })
      keepDraft(name, null)
    },
    /** Somebody else saved first. It is shown once; saving again is then a choice. */
    meet: (newer: Stored) => {
      setStored(newer)
      setNote('changed')
      window.scrollTo({ top: 0, behavior: 'instant' })
    },
  }
}
