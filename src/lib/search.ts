/** Amharic letters that sound the same and are used for each other, as [first letter of the row, row it becomes]. */
const SAME_SOUND = [
  [0x1210, 0x1200], // ሐ → ሀ
  [0x1280, 0x1200], // ኀ → ሀ
  [0x1220, 0x1230], // ሠ → ሰ
  [0x12d0, 0x12a0], // ዐ → አ
  [0x1340, 0x1338], // ፀ → ጸ
]

/** One spelling for every way people write the same word. */
const plain = (text: string) =>
  text.toLowerCase().replace(/[ሀ-ፚ]/g, (letter) => {
    let code = letter.charCodeAt(0)
    for (const [from, to] of SAME_SOUND) if (code >= from && code < from + 7) code += to - from
    // ሃ sounds like ሀ, and ኣ like አ.
    if (code === 0x1203 || code === 0x12a3) code -= 3
    return String.fromCharCode(code)
  })

/** Other words for things the shop makes. A piece can also carry its own (otherNames). */
const ALSO: Record<string, string> = { wardrobe: 'cabinet', closet: 'cabinet', cupboard: 'cabinet', couch: 'sofa' }

/** The word itself and the same word without its plural ending. */
function forms(word: string) {
  const all = [word]
  if (/[a-z]{3}s$/.test(word) && !word.endsWith('ss')) {
    all.push(word.slice(0, -1))
    if (/(ch|sh|x|s)es$/.test(word)) all.push(word.slice(0, -2))
    if (word.endsWith('ves')) all.push(`${word.slice(0, -3)}f`)
    if (word.endsWith('ies')) all.push(`${word.slice(0, -3)}y`)
  }
  if (word.length > 2 && word.endsWith('ች')) {
    // ጠረጴዛዎች → ጠረጴዛ, and ወንበሮች → ወንበር: the "o" letter goes back to its bare form.
    if (word.endsWith('ዎች')) all.push(word.slice(0, -2))
    const before = word.charCodeAt(word.length - 2)
    if (before % 8 === 6) all.push(word.slice(0, -2) + String.fromCharCode(before - 1))
  }
  return [...all, ...all.flatMap((form) => ALSO[form] ?? [])]
}

/** True when every word of the query is in the fields, in either language and in any usual spelling. `also` holds more words that are not shown. */
export function matchesQuery(fields: Array<{ en: string; am: string } | undefined>, query: string, also = '') {
  const text = plain(fields.flatMap((field) => (field ? [field.en, field.am] : [])).join(' ') + ` ${also}`)
  // ቁምሳጥን and ቁም ሳጥን are the same word.
  const joined = text.replace(/\s+/g, '')
  return plain(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => forms(word).some((form) => text.includes(form) || (/^[ሀ-ፚ]{4,}$/.test(form) && joined.includes(form))))
}
