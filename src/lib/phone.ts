/** Ethiopian or foreign numbers, with or without +, spaces or dashes: 9 to 15 digits. Used by the form and by the server. */
export const isPhone = (text: string) => text.length <= 30 && /^\+?[\d\s()-]+$/.test(text) && /^\d{9,15}$/.test(text.replace(/\D/g, ''))

/** The number as phones dial it from anywhere: 0921 559 767 becomes +251921559767. Null when the country is not clear. */
export function dialNumber(text: string): string | null {
  if (!isPhone(text.trim())) return null
  const digits = text.replace(/\D/g, '')
  if (text.trim().startsWith('+')) return `+${digits}`
  if (/^251\d{9}$/.test(digits)) return `+${digits}`
  if (/^0\d{9}$/.test(digits)) return `+251${digits.slice(1)}`
  return /^[79]\d{8}$/.test(digits) ? `+251${digits}` : null
}
