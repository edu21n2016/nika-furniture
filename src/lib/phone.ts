/** Ethiopian or foreign numbers, with or without +, spaces or dashes: 9 to 15 digits. Used by the form and by the server. */
export const isPhone = (text: string) => text.length <= 30 && /^\+?[\d\s()-]+$/.test(text) && /^\d{9,15}$/.test(text.replace(/\D/g, ''))

/** The number as phones dial it from anywhere: 0911 000 000 becomes +251911000000. Null when the country is not clear. */
export function dialNumber(text: string): string | null {
  if (!isPhone(text.trim())) return null
  const typed = text.replace(/\D/g, '')
  // Many people write +251 0911… or +0911…; the 0 belongs only to calls inside the country.
  const digits = /^2510\d{9}$/.test(typed) ? `251${typed.slice(4)}` : typed
  if (/^0\d{9}$/.test(digits)) return `+251${digits.slice(1)}`
  if (/^251\d{9}$/.test(digits)) return `+${digits}`
  if (text.trim().startsWith('+')) return digits.startsWith('0') || digits.startsWith('251') ? null : `+${digits}`
  return /^[79]\d{8}$/.test(digits) ? `+251${digits}` : null
}

/** +251911000000 as people here read it: 0911 000 000. Numbers of other countries stay as they are. */
export const readableNumber = (number: string) => number.replace(/^\+?251(\d{3})(\d{3})(\d{3})$/, '0$1 $2 $3')
