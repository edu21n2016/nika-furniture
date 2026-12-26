import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useLanguage } from '../i18n'

type Props = {
  label: string
  onClose: () => void
  children: ReactNode
  className?: string
  /** Moves the close button; normally it stands above the content. */
  closeClassName?: string
  /** Left and right arrow keys, for a dialog with a previous and a next. */
  onArrow?: (delta: -1 | 1) => void
}

// Native <dialog>: the browser handles focus trapping, Esc and making the page
// behind it inert. Clicking the dimmed backdrop also closes it.
export function Dialog({ label, onClose, children, className = '', closeClassName = '', onArrow }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const { t } = useLanguage()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return undefined
    const opener = document.activeElement
    dialog.showModal()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      if (dialog.open) dialog.close()
      // The dialog is already gone from the page here, so the browser cannot do this itself.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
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
      onKeyDown={(event) => {
        // On a film the arrows belong to its own controls.
        if (!onArrow || event.target instanceof HTMLVideoElement) return
        if (event.key === 'ArrowLeft') onArrow(-1)
        if (event.key === 'ArrowRight') onArrow(1)
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className={`m-auto max-h-[92svh] w-[min(100%-2rem,1100px)] overflow-visible bg-transparent p-0 backdrop:bg-night/95 open:animate-fade-in ${className}`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t.common.close}
        className={`btn-icon absolute -top-12 right-0 z-10 bg-white text-night hover:bg-white/85 ${closeClassName}`}
      >
        <X size={20} />
      </button>
      {children}
    </dialog>
  )
}
