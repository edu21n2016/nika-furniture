// A small helper that the browser wakes up when the internet is back, even after the page was closed
// (Chrome on Android and computers). It only sends waiting orders; it does not touch the pages.
import { sendWaiting, SYNC_TAG } from './data/outbox'

type SyncEvent = Event & { tag: string; waitUntil: (work: Promise<unknown>) => void }

self.addEventListener('sync', (event) => {
  const { tag, waitUntil } = event as SyncEvent
  if (tag !== SYNC_TAG) return
  waitUntil.call(
    event,
    sendWaiting().then((left) => {
      // An error tells the browser to try once more later.
      if (left) throw new Error('orders are still waiting')
    }),
  )
})
