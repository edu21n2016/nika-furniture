import type { Lang, Localized } from '../data/types'
import { shrinkPhoto } from '../lib/shrinkPhoto'
import type { HomePage, HomeRoom, Me, Order, OrderGroup, OrderNews, OrderPage, OrderStatus, Overview, Piece, PieceInput, PieceLine, Refusal, RoomLine, ShopInput, Status, StoredFilm, StoredPhoto, StoredVideo, VideoInput } from './types'

/** `out`: not logged in any more. `offline`: no answer. `server`: a fault on our side. The rest are the server's own reasons. */
export type Trouble = Refusal | 'out' | 'offline' | 'server'

export class AdminError extends Error {
  constructor(public trouble: Trouble) {
    super(trouble)
  }
}
export const troubleOf = (error: unknown): Trouble => (error instanceof AdminError ? error.trouble : 'server')

const REASONS: Refusal[] = ['name', 'room', 'photos', 'price', 'offer', 'text', 'film', 'file', 'large', 'full', 'gone', 'many', 'missing', 'changed', 'link', 'source', 'phone', 'whatsapp', 'telegram', 'email', 'social', 'address', 'hours', 'cover', 'same', 'used', 'rooms', 'translator']
const reason = (status: number, error?: string): Trouble => (status === 401 || status === 403 ? 'out' : (REASONS.find((entry) => entry === error) ?? (status === 413 ? 'large' : 'server')))

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/admin${path}`, {
      method,
      // When the login is over, Cloudflare sends the request to its login page. That page can only be used by the whole window.
      redirect: 'manual',
      ...(body instanceof FormData ? { body } : body !== undefined && { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
    })
  } catch {
    throw new AdminError('offline')
  }
  if (response.type === 'opaqueredirect') throw new AdminError('out')
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) throw new AdminError(reason(response.status, data?.error))
  return data
}

export const translate = (text: string, to: Lang) => call<{ text: string }>('POST', '/translate', { text, to })

export const getMe = () => call<Me>('GET', '/me')
export const getOverview = () => call<Overview>('GET', '/overview')
export const getPieces = () => call<PieceLine[]>('GET', '/products')
export const getPiece = (id: number) => call<Piece>('GET', `/products/${id}`)
/** `updatedAt`: the version that was on the screen, so the work of somebody else is not wiped. */
export const changePiece = (id: number, piece: PieceInput & { updatedAt: string }) => call<Piece>('PUT', `/products/${id}`, piece)
/** `clientId` stays the same when it is sent again, so the piece is made once. */
export const addPiece = (piece: PieceInput & { clientId: string }) => call<Piece>('POST', '/products', piece)
export const setStatus = (id: number, status: Status) => call('PUT', `/products/${id}/status`, { status })
export const deletePiece = (id: number) => call('DELETE', `/products/${id}`)
export const saveOrder = (ids: number[]) => call('PUT', '/products/order', { ids })

export const getAdminVideos = () => call<StoredVideo[]>('GET', '/videos')
export const getAdminVideo = (id: string) => call<StoredVideo>('GET', `/videos/${encodeURIComponent(id)}`)
export const changeVideo = (id: string, video: VideoInput & { updatedAt: string }) => call<StoredVideo>('PUT', `/videos/${encodeURIComponent(id)}`, video)
export const addVideo = (video: VideoInput & { clientId: string }) => call<StoredVideo>('POST', '/videos', video)
export const setVideoStatus = (id: string, status: Status) => call('PUT', `/videos/${encodeURIComponent(id)}/status`, { status })
export const deleteVideo = (id: string) => call('DELETE', `/videos/${encodeURIComponent(id)}`)
export const saveVideoOrder = (ids: string[]) => call('PUT', '/videos/order', { ids })

export const getOrders = (status: OrderGroup | undefined, query: string, before?: number) => call<OrderPage>('GET', `/orders?${new URLSearchParams({ ...(status && { status }), ...(query && { q: query }), ...(before && { before: String(before) }) })}`)
export const changeOrder = (id: number, change: { status?: OrderStatus; note?: string; seenNote?: string; spam?: boolean }) => call('PUT', `/orders/${id}`, change)
export const getOrder = (id: number) => call<Order>('GET', `/orders/${id}`)
export const getOrderNews = () => call<OrderNews>('GET', '/orders/news')
export const deleteOrder = (id: number) => call('DELETE', `/orders/${id}`)
export const orderPhoto = (id: number) => `/api/admin/orders/${id}/photo`

export const getHome = () => call<HomePage>('GET', '/home')
export const saveHomePieces = (ids: number[], seen: number[]) => call('PUT', '/home/pieces', { ids, seen })
export const getRoomLines = () => call<RoomLine[]>('GET', '/rooms')
export const getRoom = (id: number) => call<HomeRoom>('GET', `/rooms/${id}`)
type RoomInput = { name: Localized; tagline: Localized; coverId: number; topId: number | null; tvId: number | null }
export const addRoom = (room: RoomInput) => call('POST', '/rooms', room)
/** `seen`: how it was when it was opened, so the work of somebody else is not wiped. */
export const saveRoom = (id: number, room: RoomInput & { seen: string }) => call('PUT', `/rooms/${id}`, room)
export const saveRoomOrder = (ids: number[]) => call('PUT', '/rooms/order', { ids })
export const deleteRoom = (id: number) => call('DELETE', `/rooms/${id}`)
export const saveHomeSlide = (id: string, slide: { title: Localized; lead: Localized; photoId: number; seen: string }) => call('PUT', `/home/slides/${encodeURIComponent(id)}`, slide)

export const getShop = () => call<ShopInput>('GET', '/settings')
export const saveShop = (shop: ShopInput & { seen: string }) => call('PUT', '/settings', shop)

/** Makes a photo small in the browser and stores it. Large for the piece's page, small for cards. */
export async function uploadPhoto(file: Blob): Promise<StoredPhoto> {
  const [large, small] = await shrinkPhoto(file, [1600, 800]).catch(() => {
    throw new AdminError('file')
  })
  const form = new FormData()
  form.append('large', large.blob)
  form.append('small', small.blob)
  form.append('width', String(large.width))
  form.append('height', String(large.height))
  if (small.plain) form.append('plain', '1')
  if (small.light) form.append('light', '1')
  return call('POST', '/photos', form)
}

export const MOST_PHOTOS = 24
export const MOST_FILM_MB = 50

/** The size of a film, or why other people could not play it. */
async function readFilm(file: File): Promise<{ width: number; height: number }> {
  if (file.size > MOST_FILM_MB * 1024 * 1024) throw new AdminError('large')
  // New iPhones save films as HEVC, which many Android phones and computers cannot play. Its mark stands near the start or the end.
  const ends = await Promise.all([file.slice(0, 3e6), file.slice(-3e6)].map(async (part) => new TextDecoder('latin1').decode(await part.arrayBuffer())))
  if (ends.some((text) => text.includes('hvcC')) || ends[0].startsWith('ftypqt', 4)) throw new AdminError('film')
  const url = URL.createObjectURL(file)
  try {
    return await new Promise((resolve, reject) => {
      const film = document.createElement('video')
      film.preload = 'metadata'
      film.onloadedmetadata = () => (film.videoWidth ? resolve({ width: film.videoWidth, height: film.videoHeight }) : reject(new AdminError('file')))
      film.onerror = () => reject(new AdminError('file'))
      film.src = url
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Stores a film and tells how much has gone out (0 to 1). Only XMLHttpRequest can tell that. */
export async function uploadFilm(file: File, onProgress: (part: number) => void): Promise<StoredFilm> {
  const { width, height } = await readFilm(file)
  // Asked first, so nobody sends 50 MB after the login is over.
  await getMe()
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', `/api/admin/films?width=${width}&height=${height}`)
    request.responseType = 'json'
    request.upload.onprogress = ({ loaded, total }) => onProgress(loaded / total)
    request.onload = () => (request.status === 201 ? resolve(request.response) : reject(new AdminError(reason(request.status, request.response?.error))))
    // A login that ended meanwhile also looks like a broken line here, so we ask.
    request.onerror = () => getMe().then(() => reject(new AdminError('offline')), reject)
    request.send(file)
  })
}
