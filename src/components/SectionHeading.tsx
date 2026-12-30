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

type PageHeaderProps = {
  title: string
  lead?: string
  children?: ReactNode
  /** Fills the right side on wide screens; below the words on smaller ones. */
  aside: ReactNode
}

/** Top-of-page intro for inner pages (Contact). */
export function PageHeader({ title, lead, children, aside }: PageHeaderProps) {
  return (
    <header className="container-site grid animate-fade-up items-center gap-7 pb-10 pt-[100px] md:grid-cols-[1.1fr_1fr] md:gap-10 lg:gap-16 lg:pb-12 lg:pt-[116px] flat:!grid-cols-1 flat:!pb-6">
      <div>
        <h1 className="h-display wood-text text-4xl sm:text-5xl xl:text-6xl flat:!text-[2rem]">{title}</h1>
        {lead && <p className="lead mt-5 max-w-2xl flat:!mt-2">{lead}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
      {aside}
    </header>
  )
}
