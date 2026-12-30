type Connection = { saveData?: boolean; effectiveType?: string }

/** The visitor saves data, or the line is very slow (`also3g`: or not fast): only what is needed is downloaded. */
export function slowLine(also3g = false) {
  const line = (navigator as Navigator & { connection?: Connection }).connection
  return Boolean(line?.saveData || (also3g ? /2g|3g/ : /2g/).test(line?.effectiveType ?? ''))
}

/**
 * For something heavy: runs once the visitor has touched the page and rests for a moment, or after some seconds
 * without a touch, but only while `wanted` says so. So it never disturbs somebody who is scrolling or pressing.
 */
export function whenResting(run: () => void, wanted: () => boolean) {
  const ALONE = 6000
  const REST = 700
  let timer = 0
  let touched = false
  const start = () => {
    if (!wanted()) return // tried again after the next touch
    stop()
    run()
  }
  const onTouch = (event: Event) => {
    // A mouse moves all the time; only its first move counts.
    if (event.type === 'pointermove' && touched) return
    touched = true
    window.clearTimeout(timer)
    timer = window.setTimeout(start, REST)
  }
  const events = ['pointermove', 'pointerdown', 'touchmove', 'scroll', 'keydown']
  const cancelCalm = whenCalm(() => {
    events.forEach((name) => window.addEventListener(name, onTouch, { passive: true }))
    timer = window.setTimeout(start, ALONE)
  })
  const stop = () => {
    cancelCalm()
    window.clearTimeout(timer)
    events.forEach((name) => window.removeEventListener(name, onTouch))
  }
  return stop
}

/** Runs when the page has loaded and the phone has nothing else to do. Returns how to cancel it. */
export function whenCalm(run: () => void) {
  let idle = 0
  let timer = 0
  const wait = () => {
    if ('requestIdleCallback' in window) idle = window.requestIdleCallback(run, { timeout: 3000 })
    else timer = globalThis.setTimeout(run, 300) as unknown as number // iPhones
  }
  if (document.readyState === 'complete') wait()
  else window.addEventListener('load', wait, { once: true })
  return () => {
    window.removeEventListener('load', wait)
    if (idle) window.cancelIdleCallback(idle)
    globalThis.clearTimeout(timer)
  }
}
