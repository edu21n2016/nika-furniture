const once = (film: HTMLVideoElement, event: string) =>
  new Promise<void>((done, fail) => {
    film.addEventListener(event, () => done(), { once: true })
    film.addEventListener('error', () => fail(new Error('film')), { once: true })
    window.setTimeout(() => fail(new Error('too slow')), 10_000)
  })

const asTime = (seconds: number) => (Number.isFinite(seconds) ? `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}` : '')

/** A picture from the start of a film, and its length like "0:48". Without a picture when this browser cannot make one. */
export async function firstPicture(file: File): Promise<{ picture: Blob | null; duration: string }> {
  const url = URL.createObjectURL(file)
  const film = document.createElement('video')
  film.muted = true
  film.playsInline = true
  film.preload = 'auto'
  let duration = ''
  try {
    const known = once(film, 'loadedmetadata')
    film.src = url
    film.load()
    await known
    duration = asTime(film.duration)
    const there = once(film, 'seeked')
    // Not the very first picture, which is often black or shaky.
    film.currentTime = Math.min(1, film.duration / 3)
    await there
    const canvas = document.createElement('canvas')
    canvas.width = film.videoWidth
    canvas.height = film.videoHeight
    canvas.getContext('2d')?.drawImage(film, 0, 0)
    return { picture: await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.92)), duration }
  } catch {
    return { picture: null, duration }
  } finally {
    film.removeAttribute('src')
    film.load()
    URL.revokeObjectURL(url)
  }
}
