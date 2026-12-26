import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useLanguage } from '../i18n'

type Props = {
  label: string
  onClose: () => void
  children: ReactNode
  className?: string
}

// Native <dialog>: the browser handles focus trapping, Esc and making the page
// behind it inert. Clicking the dimmed backdrop also closes it.
export function Dialog({ label, onClose, children, className = '' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const { t } = useLanguage()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return undefined
    dialog.showModal()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      if (dialog.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className={`m-auto max-h-[92svh] w-[min(100%-2rem,1100px)] overflow-visible bg-transparent p-0 backdrop:bg-night/85 open:animate-fade-in ${className}`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t.common.close}
        className="btn-icon absolute -top-12 right-0 bg-white text-night hover:bg-white/85"
      >
        <X size={20} />
      </button>
      {children}
    </dialog>
  )
}
