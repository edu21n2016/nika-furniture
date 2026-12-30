export type SmallPhoto = { blob: Blob; width: number; height: number; plain: boolean; light: boolean }

const toBlob = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.82))

/** What the edges of a photo tell the site (see Photo in data/types.ts). */
function edgesOf(photo: HTMLCanvasElement) {
  const size = 100
  const small = document.createElement('canvas')
  small.width = small.height = size
  const paper = small.getContext('2d', { willReadFrequently: true })
  if (!paper) return { plain: false, light: false }
  paper.imageSmoothingQuality = 'high'
  paper.drawImage(photo, 0, 0, size, size)
  const { data } = paper.getImageData(0, 0, size, size)
  /** The colours along one side, from corner to corner. */
  const along = (upright: boolean, edge: number) => Array.from({ length: size }, (_, step) => [...data.subarray(4 * (upright ? step * size + edge : edge * size + step)).subarray(0, 3)])
  const [left, right, top, bottom] = [along(true, 0), along(true, size - 1), along(false, 0), along(false, size - 1)]
  // Both long sides are one calm colour without steps: furniture on a plain background. The site can let it run on.
  const calm = (side: number[][]) => side.every((colour, step) => !step || colour.every((value, index) => Math.abs(value - side[step - 1][index]) <= 8))
  // Rooms with white walls and bright windows stay below a third.
  const all = [left, right, top, bottom].flat()
  const white = all.filter((colour) => Math.min(...colour) >= 236).length
  return { plain: (photo.width < photo.height ? [left, right] : [top, bottom]).every(calm), light: white > all.length * 0.4 }
}

type Part = { left: number; top: number; width: number; height: number }

/**
 * The part of the photo to keep. Furniture far away on an empty white background would look tiny in the site's frames,
 * so the empty white is cut off, with some air left around the furniture. Any other photo is kept as it is.
 */
function withoutEmptyWhite(image: HTMLImageElement): Part {
  const [width, height] = [image.naturalWidth, image.naturalHeight]
  const all = { left: 0, top: 0, width, height }
  const size = 200
  const small = document.createElement('canvas')
  small.width = small.height = size
  const paper = small.getContext('2d', { willReadFrequently: true })
  if (!paper) return all
  paper.fillStyle = '#fff'
  paper.fillRect(0, 0, size, size)
  paper.imageSmoothingQuality = 'high'
  paper.drawImage(image, 0, 0, size, size)
  const { data } = paper.getImageData(0, 0, size, size)
  // Even a light shadow counts as furniture, so nothing of a white piece is lost.
  const empty = (x: number, y: number) => Math.min(...data.subarray(4 * (y * size + x), 4 * (y * size + x) + 3)) >= 246
  let [left, top, right, bottom] = [size, size, -1, -1]
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (!empty(x, y)) [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)]
  // Something reaches the edge, or there is nothing at all.
  if (right < 0 || left === 0 || top === 0 || right === size - 1 || bottom === size - 1) return all
  const air = 0.1 * Math.max(((right - left + 1) / size) * width, ((bottom - top + 1) / size) * height)
  const from = (value: number, full: number) => Math.max(0, Math.round((value / size) * full - air))
  const to = (value: number, full: number) => Math.min(full, Math.round(((value + 1) / size) * full + air))
  const part = { left: from(left, width), top: from(top, height), width: to(right, width) - from(left, width), height: to(bottom, height) - from(top, height) }
  return part.width * part.height < width * height * 0.85 ? part : all
}

async function draw(image: HTMLImageElement, part: Part, most: number): Promise<SmallPhoto> {
  const scale = Math.min(1, most / Math.max(part.width, part.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(part.width * scale))
  canvas.height = Math.max(1, Math.round(part.height * scale))
  const paper = canvas.getContext('2d')
  if (!paper) throw new Error('no canvas')
  // Clear parts would turn black in a JPEG.
  paper.fillStyle = '#fff'
  paper.fillRect(0, 0, canvas.width, canvas.height)
  paper.imageSmoothingQuality = 'high'
  paper.drawImage(image, part.left, part.top, part.width, part.height, 0, 0, canvas.width, canvas.height)
  // Older iPhones cannot make WebP and answer with a PNG, which is far too large.
  let blob = await toBlob(canvas, 'image/webp')
  if (blob?.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg')
  if (!blob) throw new Error('photo could not be made')
  return { blob, width: canvas.width, height: canvas.height, ...edgesOf(canvas) }
}

/**
 * Makes a photo from a phone small enough to send on mobile data: one version for each size, its longest side at most that many pixels.
 * Drawing it again also removes the place where it was taken. Fails when the browser cannot read the file.
 */
export async function shrinkPhoto(file: Blob, sizes: number[]): Promise<SmallPhoto[]> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const part = withoutEmptyWhite(image)
    const photos: SmallPhoto[] = []
    // One after the other: old phones have little memory.
    for (const size of sizes) photos.push(await draw(image, part, size))
    return photos
  } finally {
    URL.revokeObjectURL(url)
  }
}
