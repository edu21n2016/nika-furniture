import type { Env } from './index'

/** Every place that can use a photo or film. A new table with files must be added here, or its files are thrown away. */
const USED = [
  'SELECT 1 FROM product_photos WHERE file_id = files.id',
  'SELECT 1 FROM products WHERE film_id = files.id',
  'SELECT 1 FROM rooms WHERE cover_id = files.id OR top_id = files.id OR tv_id = files.id',
  'SELECT 1 FROM videos WHERE film_id = files.id OR poster_id = files.id',
  'SELECT 1 FROM hero_slides WHERE photo_id = files.id',
]

/**
 * Throws away uploads that nothing uses: photos taken off a piece, or uploaded for a piece that was never saved.
 * They get a week first, because somebody may still be filling in the form (PieceForm.tsx keeps it for 3 days). Files of the website itself ("/…") stay.
 */
export async function cleanFiles(env: Env) {
  const { results } = await env.DB.prepare(
    `DELETE FROM files WHERE key NOT LIKE '/%' AND created_at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 days')
     AND ${USED.map((use) => `NOT EXISTS (${use})`).join(' AND ')} RETURNING key, key_sm`,
  ).all<{ key: string; key_sm: string | null }>()
  const keys = results.flatMap(({ key, key_sm }) => (key_sm ? [key, key_sm] : [key]))
  // The storage takes at most 1000 at once.
  for (let i = 0; i < keys.length; i += 1000) {
    const part = keys.slice(i, i + 1000)
    await env.FILES.delete(part).catch((error) => console.error('left in the storage', part, error))
  }
}
