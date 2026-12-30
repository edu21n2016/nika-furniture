import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Plus, Tv } from 'lucide-react'
import { useLanguage } from '../i18n'
import { getRoomLines, saveRoomOrder } from './api'
import { OrderButton, SavedNote, Thumb, Waiting } from './listParts'
import { OrderList } from './OrderList'
import { useAdminText } from './parts'
import type { RoomLine } from './types'
import { useLoad } from './useLoad'

/** The categories of the Showroom. The first four with furniture also stand on the TV of the home page. */
export function RoomList() {
  const a = useAdminText()
  const { pick } = useLanguage()
  const { data: rooms, setData: setRooms, problem } = useLoad(getRoomLines)
  const [ordering, setOrdering] = useState(false)
  if (problem) return problem
  const picture = ({ cover }: RoomLine) => (
    <Thumb>
      <img src={cover.srcSm ?? cover.src} alt="" loading="lazy" />
    </Thumb>
  )
  if (ordering && rooms) {
    return (
      <OrderList
        start={rooms.map((room) => ({ id: room.id, name: pick(room.name), picture: picture(room) }))}
        lead={a.categoriesOrder}
        onClose={() => setOrdering(false)}
        onSave={async (items) => {
          await saveRoomOrder(items.map(({ id }) => id))
          setRooms(await getRoomLines())
        }}
      />
    )
  }
  return (
    <div>
      <Link to="/admin/furniture" className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-[15px] font-semibold text-ink-soft hover:text-accent">
        <ArrowLeft size={18} /> {a.back}
      </Link>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
        <h1 className="h-display text-2xl sm:text-4xl">{a.categories}</h1>
        <Link to="/admin/furniture/categories/new" className="btn btn-primary max-sm:w-full">
          <Plus size={20} /> {a.addCategory}
        </Link>
      </div>
      <p className="lead mt-3 max-w-3xl">{a.categoriesLead}</p>
      <SavedNote />
      {!rooms ? (
        <Waiting />
      ) : (
        <ul className="mt-5 grid gap-2.5">
          {rooms.map((room) => (
            <li key={room.id}>
              <Link to={`/admin/furniture/categories/${room.id}`} className="flex items-center gap-3 rounded-[6px] border border-ink/10 bg-card p-2.5 transition-colors hover:border-brand hover:text-accent sm:gap-5">
                {picture(room)}
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-bold leading-snug sm:text-lg">{pick(room.name)}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-ink-muted">
                    {a.piecesIn(room.pieces)}
                    {room.onHome && (
                      <span className="inline-flex items-center gap-1.5">
                        <Tv size={15} aria-hidden="true" /> {a.onTv}
                      </span>
                    )}
                    {!room.shown && <span className="font-medium text-accent">{a.categoryHidden}</span>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(rooms?.length ?? 0) > 1 && <OrderButton onPress={() => setOrdering(true)} />}
    </div>
  )
}
