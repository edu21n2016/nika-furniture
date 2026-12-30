import { useEffect, useRef, type MouseEvent } from 'react'
import { X } from 'lucide-react'
import type { Product, Room } from '../data/types'
import { useLanguage } from '../i18n'
import { ProductArticle } from '../pages/Product'
import { useAdminText } from './parts'

/** The piece's page as visitors will see it, made from what is typed now. */
export function PiecePreview({ product, room, onClose }: { product: Product; room?: Room; onClose: () => void }) {
  const a = useAdminText()
  const { t } = useLanguage()
  const block = (event: MouseEvent) => {
    if (!(event.target as Element).closest('a')) return
    event.preventDefault()
    event.stopPropagation()
  }
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    const { overflow } = document.body.style
    dialog?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      dialog?.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={a.preview}
      onCancel={(event) => {
        // The large photo inside has its own way to close.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        onClose()
      }}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-page p-0 text-ink"
    >
      <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-ink/10 bg-card px-4 py-2 sm:px-6">
        <p className="font-semibold leading-snug">{a.previewNote}</p>
        <button type="button" onClick={onClose} className="btn btn-primary btn-sm shrink-0">
          <X size={18} /> {t.common.close}
        </button>
      </div>
      {/* The links look real but lead nowhere, so nobody loses the form or sends an order by mistake. */}
      <div
        onClickCapture={block}
        onAuxClickCapture={block}
        className="[&>article]:!pt-6 lg:[&>article]:!pt-10"
      >
        <ProductArticle product={product} room={room} preview />
      </div>
    </dialog>
  )
}
