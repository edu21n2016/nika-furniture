// Turns the original photographs in media-src/ into small WebP files in
// public/media/. Each photo gets two widths: `-sm` (800px) for cards and phones,
// `-lg` (up to 1600px) for heroes and product pages.
//
// Run with: npm run images
//
// Originals stay out of public/ so the 1.5 MB PNGs are never deployed.
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'media-src')
const output = join(root, 'public', 'media')

// source file → clean public name
const photos = {
  'close_up_architectural_furniture_photography_of_a_modern_minimalist_solid_wood.png': 'walnut-bed',
  'editorial_architectural_photography_of_a_bespoke_handcrafted_solid_wood_dining.png': 'oak-dining',
  'screen.png': 'live-edge-dining',
  'funture2.png': 'walnut-sideboard',
  'master_woodworking_workshop_editorial_photography_showing_handcrafted_custom.png': 'fluted-cabinet',
  'funture3.png': 'dovetail-joinery',
  'funture4.png': 'wood-grain',
}

mkdirSync(output, { recursive: true })

for (const [file, name] of Object.entries(photos)) {
  const input = join(source, file)
  await sharp(input).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 72 }).toFile(join(output, `${name}-sm.webp`))
  await sharp(input).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(output, `${name}-lg.webp`))
  console.log(`✓ ${name}`)
}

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
await sharp(join(source, 'screen.png')).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 80 }).toFile(join(root, 'public', 'og-image.jpg'))
console.log('✓ logo, favicon, og-image')
