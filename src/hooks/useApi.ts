import { useEffect, useState } from 'react'

type State<T> = { data: T | undefined; loading: boolean; error: Error | null }

/** Runs an api.ts call and tracks loading / error. Re-runs when `deps` change. */
export function useApi<T>(load: () => Promise<T>, deps: unknown[] = []): State<T> {
  const [state, setState] = useState<State<T>>({ data: undefined, loading: true, error: null })

  useEffect(() => {
    let active = true
    setState((previous) => ({ data: previous.data, loading: true, error: null }))
    load()
      .then((data) => active && setState({ data, loading: false, error: null }))
      .catch((error: Error) => active && setState({ data: undefined, loading: false, error }))
    return () => {
      active = false
    }
  }, deps)

  return state
}
