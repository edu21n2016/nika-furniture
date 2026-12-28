/**
 * The part of an internet address that belongs to one visitor. One home has a huge number of IPv6 addresses
 * that all begin with the same four groups, so only those count.
 */
export function visitorOf(address = 'unknown') {
  if (!address.includes(':')) return address
  // An IPv4 address written the new way: ::ffff:196.188.1.2
  if (address.includes('.')) return address.slice(address.lastIndexOf(':') + 1)
  const [start, end] = address.toLowerCase().split('::')
  const groups = start ? start.split(':') : []
  if (end !== undefined) {
    const last = end ? end.split(':') : []
    while (groups.length + last.length < 8) groups.push('0')
    groups.push(...last)
  }
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':')
}

/** The visitor as a scrambled text that is different every day, so no address is kept. */
export async function scramble(visitor: string, day: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day} ${visitor}`))
  return Array.from(new Uint8Array(bytes).slice(0, 12), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
