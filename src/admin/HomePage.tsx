import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, ImagePlus, Plus, Search } from 'lucide-react'
import type { Localized, Photo } from '../data/types'
import { useShown } from '../hooks/useShown'
import { useLanguage } from '../i18n'
import { HOME_PLACES } from '../lib/homePlaces'
import { matchesQuery } from '../lib/search'
import { getHome, getPieces, saveHomePieces, troubleOf, type Trouble } from './api'
import { MoreButton, SavedNote, Waiting } from './listParts'
import { Panel, useAdminText, Wrong } from './parts'
import type { HomePage as HomeData } from './types'
import { useLoad } from './useLoad'

type Chosen = HomeData['pieces'][number]

/** A photo as it stands in its place, with its name and what can be done with it below. */
const cardClass = 'overflow-hidden rounded-[4px] border border-ink/15 bg-card'
const Picture = ({ photo, shape = 'aspect-[4/3]' }: { photo: Photo; shape?: string }) => (
  <span className={`media-frame block ${shape}`}>
    <img src={photo.srcSm ?? photo.src} alt="" loading="lazy" />
  </span>
)

/** All pieces that visitors can see, to pick one for a place on Home. */
function Choose({ taken, onChoose, onClose }: { taken: number[]; onChoose: (piece: Chosen) => void; onClose: () => void }) {
  const a = useAdminText()
  const { pick } = useLanguage()
  const { data, problem } = useLoad(getPieces)
  const [query, setQuery] = useState('')
  const pieces = data?.flatMap(({ id, name, cover, status }) => (cover && status === 'published' && !taken.includes(id) && (!query.trim() || matchesQuery([name], query)) ? [{ id, name, cover }] : []))
  const { limit, showMore, more } = useShown(pieces?.length ?? 0, 20, 'choose')
  if (problem) return problem
  return (
    <div>
      <h1 className="h-display text-2xl sm:text-4xl">{a.choosePiece}</h1>
      <p className="lead mt-2">{a.choosePieceLead}</p>
      <label className="relative mt-5 block max-w-xl">
        <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={a.search} aria-label={a.search} className="field !pl-11" />
      </label>
      {!pieces ? (
        <Waiting />
      ) : pieces.length ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {pieces.slice(0, limit).map((piece) => (
            <li key={piece.id}>
              <button type="button" onClick={() => onChoose(piece)} className={`${cardClass} w-full text-left transition-colors hover:border-brand hover:text-accent`}>
                <Picture photo={piece.cover} />
                <span className="line-clamp-2 min-h-14 p-3 font-semibold leading-snug">{pick(piece.name)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lead mt-5 rounded-[6px] border border-dashed border-ink/20 px-6 py-14 text-center">{a.nothing}</p>
      )}
      {more && <MoreButton onPress={showMore} />}
      <div className="save-bar">
        <button type="button" onClick={onClose} className="btn btn-outline">
          {a.cancel}
        </button>
      </div>
    </div>
  )
}

/** One fixed place with a photo that is changed on its own page. */
function PhotoPlace({ to, name, photo }: { to: string; name: Localized; photo: Photo }) {
  const a = useAdminText()
  const { pick } = useLanguage()
  return (
    <li>
      <Link to={to} className={`${cardClass} group flex h-full flex-col transition-colors hover:border-brand`}>
        <Picture photo={photo} />
        <span className="flex flex-1 flex-col justify-between gap-1 p-3">
          <span className="line-clamp-2 font-semibold leading-snug">{pick(name)}</span>
          <span className="flex min-h-9 items-center gap-2 text-[15px] font-semibold text-accent">
            <ImagePlus size={17} aria-hidden="true" /> {a.change}
          </span>
        </span>
      </Link>
    </li>
  )
}

/** The home page: always the same number of places, so its design stays. The shop changes what is in them. */
export function HomePage() {
  const a = useAdminText()
  const { pick } = useLanguage()
  const { data: home, setData: setHome, problem } = useLoad(getHome)
  const [place, setPlace] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  if (problem) return problem

  const save = async (pieces: Chosen[]) => {
    if (!home) return
    const before = home
    setBusy(true)
    setTrouble(null)
    setHome((now) => now && { ...now, pieces })
    try {
      await saveHomePieces(pieces.map(({ id }) => id), before.pieces.map(({ id }) => id))
    } catch (error) {
      const what = troubleOf(error)
      // Somebody else changed the pieces: show how it is now, so the choice is made again on the right list.
      const now = what === 'changed' || what === 'gone' ? await getHome().catch(() => null) : null
      setHome(now ?? before)
      setTrouble(what)
    }
    setBusy(false)
  }
  const close = () => {
    setPlace(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (place !== null && home) {
    return (
      <Choose
        taken={home.pieces.map(({ id }) => id)}
        onClose={close}
        onChoose={(piece) => {
          const next = [...home.pieces]
          next[Math.min(place, next.length)] = piece
          void save(next)
          close()
        }}
      />
    )
  }
  const grid = 'mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4'
  return (
    <div>
      <h1 className="h-display text-2xl sm:text-4xl">{a.nav.home}</h1>
      <p className="lead mt-3 max-w-3xl">{a.homeLead}</p>
      <SavedNote />
      {!home ? (
        <Waiting />
      ) : (
        <div className="mt-5 grid gap-4 sm:gap-5">
          <Panel title={a.homePieces} lead={a.homePiecesLead}>
            <ol className={`${grid} lg:grid-cols-5`}>
              {Array.from({ length: HOME_PLACES }, (_, index) => {
                const piece = home.pieces[index]
                if (!piece) {
                  return (
                    <li key={`empty-${index}`}>
                      <button type="button" disabled={busy} onClick={() => setPlace(index)} className="flex h-full min-h-40 w-full flex-col items-center justify-center gap-2 rounded-[4px] border-2 border-dashed border-ink/25 px-3 text-center font-semibold transition-colors hover:border-accent hover:text-accent">
                        <Plus size={26} aria-hidden="true" className="text-accent" /> {a.choosePiece}
                      </button>
                    </li>
                  )
                }
                const name = pick(piece.name)
                return (
                  <li key={piece.id} className={`${cardClass} flex flex-col ${index ? '' : 'max-lg:col-span-2'}`}>
                    <span className="relative">
                      <Picture photo={piece.cover} shape={index ? undefined : 'aspect-[16/9] sm:max-lg:aspect-[8/3] lg:aspect-[4/3]'} />
                      <span className="absolute left-2 top-2 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">{index ? index + 1 : a.mainPiece}</span>
                    </span>
                    <span className="line-clamp-2 min-h-[3.75rem] flex-1 p-3 pb-1 font-semibold leading-snug">{name}</span>
                    <span className="flex border-t border-ink/10">
                      <button type="button" disabled={busy} onClick={() => setPlace(index)} aria-label={`${a.change}: ${name}`} className="min-h-12 flex-1 px-3 text-left text-[15px] font-semibold text-accent transition-colors hover:bg-mist">
                        {a.change}
                      </button>
                      <button
                        type="button"
                        disabled={busy || !index}
                        onClick={() => {
                          const next = [...home.pieces]
                          next.splice(index - 1, 0, ...next.splice(index, 1))
                          void save(next)
                        }}
                        aria-label={`${a.earlier}: ${name}`}
                        title={a.earlier}
                        className="grid w-12 place-items-center border-l border-ink/10 transition-colors hover:bg-mist hover:text-accent disabled:opacity-25"
                      >
                        <ArrowUp size={18} />
                      </button>
                    </span>
                  </li>
                )
              })}
            </ol>
            <Wrong>{trouble && a.trouble[trouble]}</Wrong>
          </Panel>
          <Panel title={a.homeRooms} lead={a.homeRoomsLead}>
            <ul className={`${grid} sm:!grid-cols-4`}>
              {home.rooms.map((room) => (
                <PhotoPlace key={room.id} to={`/admin/furniture/categories/${room.id}`} name={room.name} photo={room.cover} />
              ))}
            </ul>
            <Link to="/admin/furniture/categories" className="mt-4 inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4">
              {a.allCategories}
            </Link>
          </Panel>
          <Panel title={a.homeSlides} lead={a.homeSlidesLead}>
            <ul className={grid}>
              {home.slides.map((slide) => (
                <PhotoPlace key={slide.id} to={`/admin/home/slides/${slide.id}`} name={slide.title} photo={slide.photo} />
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </div>
  )
}
