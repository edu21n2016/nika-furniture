export type SmallPhoto = { blob: Blob; width: number; height: number }

const toBlob = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.82))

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
  return { blob, width: canvas.width, height: canvas.height }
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
