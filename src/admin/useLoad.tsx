import { useCallback, useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { useLanguage } from '../i18n'
import { troubleOf, type Trouble } from './api'
import { LogInAgain } from './LogInAgain'
import { useAdminText } from './parts'

/** Loads something for a page. `problem` is what to show instead when it could not. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>()
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const again = useCallback(() => {
    let active = true
    setTrouble(null)
    load().then(
      (result) => active && setData(result),
      (error) => active && setTrouble(troubleOf(error)),
    )
    return () => {
      active = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(again, [again])
  return { data, setData, problem: trouble && <Problem trouble={trouble} onRetry={again} /> }
}

function Problem({ trouble, onRetry }: { trouble: Trouble; onRetry: () => void }) {
  const a = useAdminText()
  const { t } = useLanguage()
  if (trouble === 'out') return <LogInAgain />
  return (
    <div role="alert" className="rounded-[6px] border border-ink/10 bg-card px-6 py-12 text-center">
      <p className="lead">{a.trouble[trouble]}</p>
      {trouble !== 'gone' && (
        <button type="button" onClick={onRetry} className="btn btn-outline mt-5">
          <RotateCcw size={16} /> {t.common.retry}
        </button>
      )}
    </div>
  )
}
