type Connection = { saveData?: boolean; effectiveType?: string }

/** The visitor saves data, or the line is very slow (`also3g`: or not fast): only what is needed is downloaded. */
export function slowLine(also3g = false) {
  const line = (navigator as Navigator & { connection?: Connection }).connection
  return Boolean(line?.saveData || (also3g ? /2g|3g/ : /2g/).test(line?.effectiveType ?? ''))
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
