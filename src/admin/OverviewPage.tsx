import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { getOverview } from './api'
import { Panel, useAdminText } from './parts'
import { useLoad } from './useLoad'

const size = (bytes: number) => (bytes < 1e9 ? `${Math.ceil(bytes / 1e6)} MB` : `${(bytes / 1e9).toFixed(1).replace('.0', '')} GB`)

export function OverviewPage() {
  const a = useAdminText()
  const { data, problem } = useLoad(getOverview)
  if (problem) return problem
  const part = data ? data.storedBytes / data.mostStored : 0
  return (
    <div className="grid gap-4 sm:gap-5">
      <div className="mb-2 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="h-display text-2xl sm:text-4xl">{a.hello}</h1>
        <Link to="/admin/furniture/new" className="btn btn-primary shrink-0">
          <Plus size={20} /> {a.add}
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
        {[
          { to: '/admin/furniture?show=published', label: a.onSite, count: data?.published },
          { to: '/admin/furniture?show=draft', label: a.drafts, count: data?.drafts },
        ].map(({ to, label, count }) => (
          <Link key={to} to={to} className="rounded-[6px] border border-ink/10 bg-card p-4 transition-colors hover:border-brand sm:p-6">
            <span className="block text-[15px] font-semibold text-ink-soft">{label}</span>
            <span className="mt-2 block text-4xl font-extrabold tabular-nums sm:text-5xl">{count ?? '…'}</span>
          </Link>
        ))}
        <Panel className="max-lg:col-span-2">
          <span className="block text-[15px] font-semibold text-ink-soft">{a.newOrders}</span>
          <span className={`mt-2 block text-4xl font-extrabold tabular-nums sm:text-5xl ${data?.newOrders ? 'text-accent' : ''}`}>{data?.newOrders ?? '…'}</span>
        </Panel>
      </div>
      <Panel>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="font-semibold">{a.storage}</h2>
          <p className="text-[15px] tabular-nums text-ink-muted">{data ? a.storageUsed(size(data.storedBytes), size(data.mostStored)) : '…'}</p>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-mist-deep">
          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, Math.max(part * 100, part ? 1 : 0))}%` }} />
        </div>
        {part > 0.85 && <p className="mt-3 font-medium text-accent">{a.storageFull}</p>}
      </Panel>
    </div>
  )
}
