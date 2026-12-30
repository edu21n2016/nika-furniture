import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import type { Photo } from '../data/types'
import { useLanguage } from '../i18n'
import { Img } from './Img'
import { WoodFrame } from './wood/WoodFrame'

export type Board = { slug: string | null; name: string; count: number; to: string }

type Props = {
  boards: Board[]
  active: string | null
  /** Words on the photo. Longer ones without a lead are set smaller. */
  title: string
  lead?: string
  photo: Photo
  /** Part of the photo to keep in view. */
  focus?: string
  /** The furniture below. The closed stack shows while this is on screen. */
  resultsRef: RefObject<HTMLElement | null>
}

/** Name burned into the wood at the left, number of pieces at the right. */
function BoardText({ board, children }: { board: Board; children?: ReactNode }) {
  const { t } = useLanguage()
  return (
    <>
      <span className="truncate text-[17px] font-bold max-[350px]:text-sm sm:text-lg md:max-lg:text-[15px]">{board.name}</span>
      <span className="flex shrink-0 items-center gap-2 text-sm font-semibold">
        {t.common.pieces(board.count)}
        {children}
      </span>
    </>
  )
}

function Boards({ boards, active, onPick }: { boards: Board[]; active: string | null; onPick?: () => void }) {
  return (
    <ul className="stack">
      {boards.map((board) => (
        <li key={board.slug ?? 'all'}>
          <Link to={board.to} onClick={onPick} aria-current={board.slug === active ? 'page' : undefined} className={`timber ${board.count ? '' : 'timber-empty'}`}>
            <BoardText board={board} />
            {board.slug === active && <span aria-hidden="true" className="timber-dust" />}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/**
 * Top of the showroom: the rooms as a stack of boards beside a framed photo. The chosen board slides out.
 * Further down the page the stack closes into one board under the menu.
 */
export function TimberStack({ boards, active, title, lead, photo, focus, resultsRef }: Props) {
  const { t } = useLanguage()
  const stackRef = useRef<HTMLElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const picked = useRef(false)
  const [stackSeen, setStackSeen] = useState(true)
  const [resultsSeen, setResultsSeen] = useState(false)
  const [open, setOpen] = useState(false)
  const closed = !stackSeen && resultsSeen
  const current = boards.find((board) => board.slug === active)

  useEffect(() => {
    if (!stackRef.current || !resultsRef.current) return undefined
    const watch = (element: HTMLElement, top: number, report: (seen: boolean) => void) => {
      const observer = new IntersectionObserver((entries) => report(entries[entries.length - 1].isIntersecting), { rootMargin: `-${top}px 0px 0px` })
      observer.observe(element)
      return observer
    }
    const observers = [watch(stackRef.current, 80, setStackSeen), watch(resultsRef.current, 200, setResultsSeen)]
    return () => observers.forEach((observer) => observer.disconnect())
  }, [resultsRef])

  useEffect(() => {
    if (!closed) setOpen(false)
  }, [closed])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    const onPress = (event: PointerEvent) => {
      if (!barRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPress)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPress)
    }
  }, [open])

  // A room chosen from the closed stack starts at its first piece.
  useEffect(() => {
    if (!picked.current) return
    picked.current = false
    resultsRef.current?.scrollIntoView()
  }, [active, resultsRef])

  return (
    <>
      <header className="container-site grid gap-3 pt-[92px] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-5 lg:gap-8 lg:pt-[116px]">
        <WoodFrame className="grid md:order-last">
          <div className="relative flex h-full min-h-[84px] items-end bg-mist-deep">
            <Img key={photo.src} photo={photo} focus={focus} alt="" eager sizes="(min-width: 768px) 58vw, 100vw" className="absolute inset-0 h-full w-full animate-fade-in object-cover" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#1c0e07]/95 via-[#1c0e07]/60 to-[#1c0e07]/10 md:from-[#1c0e07]/90 md:via-[#1c0e07]/45 md:via-50% md:to-transparent" />
            <div key={title} className="relative animate-fade-up px-4 pb-3 sm:px-6 md:pb-6 lg:px-9 lg:pb-7">
              <p className={`h-display wood-light ${lead ? 'text-[1.6rem] sm:text-4xl xl:text-5xl' : 'max-w-2xl text-xl sm:text-3xl xl:text-4xl'}`}>{title}</p>
              {lead && <p className="on-photo mt-3 hidden max-w-xl leading-relaxed text-white/95 md:block flat:!hidden">{lead}</p>}
            </div>
          </div>
        </WoodFrame>
        <nav ref={stackRef} aria-label={t.nav.browseRooms} className="min-h-[256px]">
          <Boards boards={boards} active={active} />
        </nav>
      </header>

      {closed && current && (
        <div className="pointer-events-none fixed inset-x-0 top-[72px] z-40 animate-fade-in lg:top-20">
          <div className="container-site">
            <div ref={barRef} className="pointer-events-auto sm:max-w-sm">
              <button ref={toggleRef} type="button" aria-expanded={open} aria-controls="room-boards" onClick={() => setOpen((value) => !value)} className="timber timber-dark">
                <BoardText board={current}>
                  <ChevronDown size={18} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
                </BoardText>
              </button>
              {open && (
                <nav id="room-boards" aria-label={t.nav.browseRooms} className="-mx-2 max-h-[calc(100svh-140px)] animate-fade-up overflow-y-auto rounded-b-ui bg-page p-2 pt-3 shadow-lift">
                  <Boards
                    boards={boards}
                    active={active}
                    onPick={() => {
                      picked.current = true
                      setOpen(false)
                      toggleRef.current?.focus({ preventScroll: true })
                    }}
                  />
                </nav>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
