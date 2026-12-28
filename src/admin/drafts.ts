// What is being typed stays on the phone until it is saved: phones often close a page while the camera is open.
import type { Form } from './PieceForm'

// Counted from the first change, because photos that no piece uses are thrown away a week after they were added (worker/cleaning.ts).
const KEEP_FOR = 3 * 24 * 60 * 60 * 1000
const KEY = 'anika-piece-'

/** `updatedAt`: the version of the piece that was being changed. `at`: when the typing began. */
type Draft = { form: Form; updatedAt: string; at: number; clientId: string }

export function readDraft(id: string): Draft | null {
  try {
    const draft: Draft | null = JSON.parse(window.localStorage.getItem(KEY + id) ?? 'null')
    return draft && Date.now() - draft.at < KEEP_FOR ? draft : null
  } catch {
    return null
  }
}

export function keepDraft(id: string, draft: Draft | null) {
  try {
    if (draft) window.localStorage.setItem(KEY + id, JSON.stringify(draft))
    else window.localStorage.removeItem(KEY + id)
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
