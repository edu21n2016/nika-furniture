/** Lower-case text of every searchable field of a product, in both languages. */
export function matchesQuery(fields: Array<{ en: string; am: string } | undefined>, query: string) {
  const haystack = fields
    .flatMap((field) => (field ? [field.en, field.am] : []))
    .join(' ')
    .toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term))
}
