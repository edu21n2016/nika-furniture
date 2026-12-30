import { useEffect, useState } from 'react'
import { forgetAnswers } from '../data/api'

type State<T> = { data: T | undefined; loading: boolean; error: Error | null }

/** What the open page shows, each able to load itself again. */
const shown = new Set<() => void>()
let asked = Date.now()

/** Asks for everything on the page again, so new furniture shows without a refresh. Not when that was done less than `gap` ms ago. */
export function lookForNews(gap: number) {
  if (document.hidden || Date.now() - asked < gap) return
  asked = Date.now()
  forgetAnswers()
  shown.forEach((loadAgain) => loadAgain())
}

// The visitor comes back to the page. The browser itself keeps an answer for 5 seconds (worker/site.ts), so asking sooner brings nothing new.
const onReturn = () => lookForNews(6000)
document.addEventListener('visibilitychange', onReturn)
window.addEventListener('focus', onReturn)

/** Runs an api.ts call and tracks loading / error. Re-runs when `deps` change, and quietly when there may be news. */
export function useApi<T>(load: () => Promise<T>, deps: unknown[] = []): State<T> {
  const [state, setState] = useState<State<T>>({ data: undefined, loading: true, error: null })

  useEffect(() => {
    let active = true
    let latest = 0
    const run = (quiet: boolean) => {
      const turn = (latest += 1)
      const current = () => active && turn === latest
      load()
        .then((data) => {
          // The same answer changes nothing on the page.
          if (current()) setState((previous) => (quiet && !previous.loading && JSON.stringify(previous.data) === JSON.stringify(data) ? previous : { data, loading: false, error: null }))
        })
        .catch((error: Error) => {
          // No internet while looking for news: the page keeps what it shows.
          if (current()) setState((previous) => (quiet && previous.data !== undefined ? { ...previous, loading: false } : { data: undefined, loading: false, error }))
        })
    }
    const loadAgain = () => run(true)
    setState((previous) => ({ data: previous.data, loading: true, error: null }))
    run(false)
    shown.add(loadAgain)
    return () => {
      active = false
      shown.delete(loadAgain)
    }
  }, deps)

  return state
}
