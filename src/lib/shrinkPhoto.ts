export type SmallPhoto = { blob: Blob; width: number; height: number; plain: boolean }

const toBlob = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.82))

/** True when both long edges are one calm colour without steps: furniture on a plain background. The site can then let the background run on. */
function hasPlainEdges(photo: HTMLCanvasElement) {
  const size = 100
  const small = document.createElement('canvas')
  small.width = small.height = size
  const paper = small.getContext('2d', { willReadFrequently: true })
  if (!paper) return false
  paper.imageSmoothingQuality = 'high'
  paper.drawImage(photo, 0, 0, size, size)
  const { data } = paper.getImageData(0, 0, size, size)
  const tall = photo.width < photo.height
  return [0, size - 1].every((edge) => {
    const at = (step: number) => 4 * (tall ? step * size + edge : edge * size + step)
    for (let step = 1; step < size; step += 1) for (let colour = 0; colour < 3; colour += 1) if (Math.abs(data[at(step) + colour] - data[at(step - 1) + colour]) > 8) return false
    return true
  })
}

async function draw(image: HTMLImageElement, most: number): Promise<SmallPhoto> {
  const scale = Math.min(1, most / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const paper = canvas.getContext('2d')
  if (!paper) throw new Error('no canvas')
  // Clear parts would turn black in a JPEG.
  paper.fillStyle = '#fff'
  paper.fillRect(0, 0, canvas.width, canvas.height)
  paper.imageSmoothingQuality = 'high'
  paper.drawImage(image, 0, 0, canvas.width, canvas.height)
  // Older iPhones cannot make WebP and answer with a PNG, which is far too large.
  let blob = await toBlob(canvas, 'image/webp')
  if (blob?.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg')
  if (!blob) throw new Error('photo could not be made')
  return { blob, width: canvas.width, height: canvas.height, plain: hasPlainEdges(canvas) }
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
    const photos: SmallPhoto[] = []
    // One after the other: old phones have little memory.
    for (const size of sizes) photos.push(await draw(image, size))
    return photos
  } finally {
    URL.revokeObjectURL(url)
  }
}
