import { Link } from 'react-router-dom'
import { ChevronRight, ImagePlus, Plus } from 'lucide-react'
import { useLanguage } from '../i18n'
import { getOverview } from './api'
import { whenWritten } from './OrdersPage'
import { Panel, useAdminText } from './parts'
import { useLoad } from './useLoad'

const size = (bytes: number) => (bytes < 1e9 ? `${Math.ceil(bytes / 1e6)} MB` : `${(bytes / 1e9).toFixed(1).replace('.0', '')} GB`)

const rowClass = 'flex min-h-14 items-center gap-3 rounded-ui px-2 py-2.5 transition-colors hover:bg-mist hover:text-accent'

export function OverviewPage() {
  const a = useAdminText()
  const { lang, pick } = useLanguage()
  const { data, problem } = useLoad(getOverview)
  if (problem) return problem
  const missing = [
    { to: '/admin/furniture?show=half', count: data?.halfPieces ?? 0, words: a.halfPieces },
    { to: '/admin/videos?show=half', count: data?.halfVideos ?? 0, words: a.halfVideos },
  ].filter(({ count }) => count)
  const part = data ? data.storedBytes / data.mostStored : 0
  return (
    <div className="grid gap-4 sm:gap-5">
      <div className="mb-2 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="h-display text-2xl sm:text-4xl">{a.hello}</h1>
        <div className="grid shrink-0 grid-cols-2 gap-3 sm:flex sm:flex-wrap">
          <Link to="/admin/furniture/new" className="btn btn-primary max-sm:px-3">
            <Plus size={20} /> {a.add}
          </Link>
          <Link to="/admin/videos/new" className="btn btn-outline max-sm:px-3">
            <Plus size={20} /> {a.addVideo}
          </Link>
          <Link to="/admin/home" className="btn btn-outline max-sm:col-span-2">
            <ImagePlus size={20} /> {a.changeHome}
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {[
          { to: '/admin/orders?show=new', label: a.newOrders, count: data?.newOrders, alert: Boolean(data?.newOrders) },
          { to: '/admin/furniture?show=published', label: a.onSite, count: data?.published },
          { to: '/admin/furniture?show=draft', label: a.drafts, count: data?.drafts },
          { to: '/admin/videos', label: a.nav.videos, count: data?.videos },
        ].map(({ to, label, count, alert }) => (
          <Link key={to} to={to} className="rounded-[6px] border border-ink/10 bg-card p-4 transition-colors hover:border-brand sm:p-6">
            <span className="block text-[15px] font-semibold text-ink-soft">{label}</span>
            <span className={`mt-2 block text-4xl font-extrabold tabular-nums sm:text-5xl ${alert ? 'text-accent' : ''}`}>{count ?? '…'}</span>
          </Link>
        ))}
      </div>
      {Boolean(data?.latest.length || missing.length) && (
        <div className={`grid items-start gap-4 sm:gap-5 ${data?.latest.length && missing.length ? 'lg:grid-cols-2' : ''}`}>
          {Boolean(data?.latest.length) && (
            <Panel title={a.waiting}>
              <ul className="-mx-2 mt-2">
                {data!.latest.map((order) => (
                  <li key={order.id} className="border-t border-ink/10 first:border-0">
                    <Link to={`/admin/orders?show=new#order-${order.id}`} className={rowClass}>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 break-all font-semibold">{order.name}</span>
                        <span className="block text-[15px] text-ink-muted">
                          {order.piece && `${pick(order.piece)} · `}
                          {whenWritten(order.writtenAt, lang)}
                        </span>
                      </span>
                      <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {missing.length > 0 && (
            <Panel title={a.half}>
              <ul className="-mx-2 mt-2">
                {missing.map(({ to, count, words }) => (
                  <li key={to} className="border-t border-ink/10 first:border-0">
                    <Link to={to} className={rowClass}>
                      <span className="min-w-0 flex-1 font-semibold">{words(count)}</span>
                      <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}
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
