import type { ReactNode } from 'react'

type Props = {
  title: string
  lead?: string
  /** Optional link or button shown at the right on wide screens. */
  action?: ReactNode
}

/** The one heading pattern for every section. */
export function SectionHeading({ title, lead, action }: Props) {
  return (
    <div className="mb-8 flex flex-col gap-6 md:mb-12 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{title}</h2>
        {lead && <p className="lead mt-4">{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/** Top-of-page intro for inner pages (Showroom, Videos, About, Contact). */
export function PageHeader({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  return (
    <header className="container-site animate-fade-up pb-10 pt-28 sm:pb-14 sm:pt-36">
      <h1 className="h-display wood-text max-w-4xl text-4xl sm:text-5xl lg:text-6xl">{title}</h1>
      {lead && <p className="lead mt-5 max-w-2xl">{lead}</p>}
      {children && <div className="mt-8">{children}</div>}
    </header>
  )
}
