/**
 * Whether a request comes from our own pages. Browsers add these headers themselves, so another website cannot change them.
 * Undefined when the browser says nothing.
 */
export function fromOurSite(headers: Headers): boolean | undefined {
  const site = headers.get('Sec-Fetch-Site')
  if (site) return site === 'same-origin'
  const origin = headers.get('Origin')
  if (!origin) return undefined
  return URL.canParse(origin) && new URL(origin).host === headers.get('Host')
}
