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

/** After logging out, the next person on this phone finds nothing. */
export function forgetDrafts() {
  try {
    for (const key of Object.keys(window.localStorage)) if (key.startsWith(KEY)) window.localStorage.removeItem(key)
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
  const [mark] = useState(() => ({ at: kept?.at ?? Date.now(), clientId: kept?.clientId ?? crypto.randomUUID() }))
  const [form, setForm] = useState<Form>(() => kept?.form ?? start)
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
    },
    /** Saved or deleted: nothing to keep any more. */
    done: () => keepDraft(name, null),
    /** Somebody else saved first. It is shown once; saving again is then a choice. */
    meet: (newer: Stored) => {
      setStored(newer)
      setNote('changed')
      window.scrollTo({ top: 0, behavior: 'instant' })
    },
  }
}
