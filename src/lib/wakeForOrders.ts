import { SYNC_TAG } from '../data/outbox'

type Helper = ServiceWorkerRegistration & { sync: { register: (tag: string) => Promise<void> } }
const possible = () => import.meta.env.PROD && 'serviceWorker' in navigator && 'SyncManager' in window

/** Fetches the small helper (sw.ts) while there is internet; without internet it could not be fetched any more. */
export async function prepareHelper() {
  if (possible()) await navigator.serviceWorker.register('/sw.js', { type: 'module' }).catch(() => undefined)
}

/** Asks the browser to send waiting orders even after the page is closed. Browsers that cannot (iPhones) send them at the next visit. */
export async function wakeForOrders() {
  if (!possible()) return
  try {
    await ((await navigator.serviceWorker.ready) as Helper).sync.register(SYNC_TAG)
  } catch {
    // The open page and the next visit still send the order.
  }
}
