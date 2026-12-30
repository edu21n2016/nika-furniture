// Turns the original photographs in media-src/ into small WebP files in
// public/media/. Each photo gets two widths: `-sm` (800px) for cards and phones,
// `-lg` (up to 1600px) for heroes and product pages.
//
// Run with: npm run images
//
// Originals stay out of public/ so the 1.5 MB PNGs are never deployed.
import { mkdirSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'media-src')
const output = join(root, 'public', 'media')

// source file → clean public name
const photos = {
  'master_woodworking_workshop_editorial_photography_showing_handcrafted_custom.png': 'fluted-cabinet',
  'funture3.png': 'dovetail-joinery',
}

mkdirSync(output, { recursive: true })

for (const [file, name] of Object.entries(photos)) {
  const input = join(source, file)
  await sharp(input).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 72 }).toFile(join(output, `${name}-sm.webp`))
  await sharp(input).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(output, `${name}-lg.webp`))
  console.log(`✓ ${name}`)
}

// The shop's own work: photos in media-src/work/, and the first pictures of its films in work/posters/.
const work = join(source, 'work')
mkdirSync(join(output, 'work', 'posters'), { recursive: true })
const pictures = (folder) => readdirSync(folder).filter((file) => file.endsWith('.jpg'))
for (const file of pictures(work)) {
  const name = file.replace('.jpg', '')
  // Small places on phones (Img.tsx).
  await sharp(join(work, file)).resize({ width: 400, withoutEnlargement: true }).webp({ quality: 68 }).toFile(join(output, 'work', `${name}-xs.webp`))
  await sharp(join(work, file)).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 74 }).toFile(join(output, 'work', `${name}-sm.webp`))
  await sharp(join(work, file)).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(join(output, 'work', `${name}-lg.webp`))
}
for (const file of pictures(join(work, 'posters'))) {
  const name = file.replace('.jpg', '')
  await sharp(join(work, 'posters', file)).resize({ width: 450 }).webp({ quality: 70 }).toFile(join(output, 'work', 'posters', `${name}-sm.webp`))
  await sharp(join(work, 'posters', file)).webp({ quality: 72 }).toFile(join(output, 'work', 'posters', `${name}.webp`))
}
console.log('✓ the shop’s own work')

// Logo: header/footer mark, favicon and social preview.
const logo = join(source, 'logow-removebg-preview.png')
// Header/footer mark: the "A" block and NIKA wordmark only — the tagline and phone
// number in the full logo are unreadable at header size. The letters are cut-outs,
// so the mark is flattened onto white to read on photos and on the dark footer.
const mark = await sharp(logo).extract({ left: 0, top: 0, width: 480, height: 372 }).toBuffer()
const markOnWhite = await sharp(await sharp(mark).trim().toBuffer()).extend({ top: 10, bottom: 10, left: 10, right: 10, background: '#ffffff' }).flatten({ background: '#ffffff' }).toBuffer()
await sharp(markOnWhite).resize({ height: 160 }).webp({ quality: 90 }).toFile(join(output, 'logo-mark.webp'))
await sharp(markOnWhite).resize(64, 64, { fit: 'contain', background: '#ffffff' }).png().toFile(join(root, 'public', 'favicon.png'))
await sharp(markOnWhite).resize(180, 180, { fit: 'contain', background: '#ffffff' }).png().toFile(join(root, 'public', 'apple-touch-icon.png'))
await sharp(join(work, 'hero-living.jpg')).extract({ left: 0, top: 710, width: 1080, height: 567 }).resize(1200, 630).jpeg({ quality: 80 }).toFile(join(root, 'public', 'og-image.jpg'))
console.log('✓ logo, favicon, og-image')
