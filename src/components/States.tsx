import { RotateCcw } from 'lucide-react'
import { useLanguage } from '../i18n'

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { t } = useLanguage()
  return (
    <div className="rounded-md border border-ink/10 bg-white/70 px-6 py-12 text-center">
      <p className="lead">{t.common.error}</p>
      <button type="button" onClick={onRetry ?? (() => window.location.reload())} className="btn btn-outline mt-6">
        <RotateCcw size={16} /> {t.common.retry}
      </button>
    </div>
  )
}

export function EmptyState({ text }: { text: string }) {
  return <p className="lead rounded-md border border-dashed border-ink/15 px-6 py-16 text-center">{text}</p>
}

/** Placeholder grid shown while cards load. */
export function CardSkeletons({ count = 6, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <div className="skeleton aspect-[4/5]" />
          <div className="skeleton mt-4 h-5 w-2/3" />
          <div className="skeleton mt-2 h-4 w-1/2" />
        </div>
      ))}
    </div>
  )
}
