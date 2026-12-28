import { hasDrafts } from './drafts'
import { useAdminText } from './parts'

/** Cloudflare shows its login when the whole page is opened again. */
export function LogInAgain() {
  const a = useAdminText()
  return (
    <div role="alert" className="mx-auto max-w-md rounded-[6px] border border-ink/10 bg-card px-6 py-9 text-center">
      <img src="/media/logo-mark.webp" alt="" width={56} height={48} className="logo-mark mx-auto mb-6 h-12 w-auto" />
      <h1 className="h-title text-2xl">{a.outTitle}</h1>
      {hasDrafts() && <p className="lead mt-2">{a.outLead}</p>}
      <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-6 w-full">
        {a.logIn}
      </button>
    </div>
  )
}
