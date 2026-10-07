import type { ReactNode } from 'react'
import { useReveal } from '../hooks/useReveal'

type Props = {
  kicker: string
  title: string
  lead?: string
  /** Optional link or button shown at the right on wide screens. */
  action?: ReactNode
  align?: 'left' | 'center'
  dark?: boolean
}

/** The one heading pattern for every section: small label, serif title, optional lead. */
export function SectionHeading({ kicker, title, lead, action, align = 'left', dark = false }: Props) {
  const ref = useReveal<HTMLDivElement>()
  const centered = align === 'center'
  return (
    <div
      ref={ref}
      className={`reveal mb-10 flex flex-col gap-6 md:mb-14 ${centered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'}`}
    >
      <div className="max-w-2xl">
        <p className={`kicker ${dark ? 'text-wood-light' : ''}`}>{kicker}</p>
        <h2 className={`h-display mt-4 text-4xl sm:text-5xl lg:text-[3.5rem] ${dark ? 'text-white' : ''}`}>{title}</h2>
        {lead && <p className={`lead mt-5 ${dark ? 'text-white/70' : ''}`}>{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/** Top-of-page intro for inner pages (Showroom, Videos, About, Contact). */
export function PageHeader({ kicker, title, lead, children }: { kicker: string; title: string; lead?: string; children?: ReactNode }) {
  return (
    <header className="bg-gradient-to-b from-sand to-cream pb-12 pt-32 sm:pb-16 sm:pt-40">
      <div className="container-site animate-fade-up">
        <p className="kicker">{kicker}</p>
        <h1 className="h-display mt-5 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">{title}</h1>
        {lead && <p className="lead mt-6 max-w-2xl">{lead}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </header>
  )
}
