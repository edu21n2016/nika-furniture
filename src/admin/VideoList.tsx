import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Film, Plus } from 'lucide-react'
import { useShown } from '../hooks/useShown'
import { useLanguage } from '../i18n'
import { deleteVideo, getAdminVideos, saveVideoOrder, setVideoStatus, troubleOf, type Trouble } from './api'
import { DeletedNote, DeleteSign, HalfFilter, MoreButton, OrderButton, SavedNote, ShowSwitch, Thumb, Waiting } from './listParts'
import { OrderList } from './OrderList'
import { DeleteSure, useAdminText, Wrong } from './parts'
import type { Status, StoredVideo } from './types'
import { useLoad } from './useLoad'

const isHalf = (video: StoredVideo) => [video.title, video.caption].some(({ en, am }) => Boolean(en) !== Boolean(am))

export function VideoList() {
  const a = useAdminText()
  const { t, pick } = useLanguage()
  const { data: videos, setData: setVideos, problem } = useLoad(getAdminVideos)
  const [trouble, setTrouble] = useState<{ id: string; what: Trouble } | null>(null)
  const [busy, setBusy] = useState('')
  const [ordering, setOrdering] = useState(false)
  /** The note about the last saving is old news after the next change. */
  const [noted, setNoted] = useState(false)
  const half = useSearchParams()[0].get('show') === 'half'
  const shown = videos?.filter((video) => !half || isHalf(video))
  const { limit, showMore, more } = useShown(shown?.length ?? 0, 20)
  /** Waits for a second yes. */
  const [sure, setSure] = useState<string | null>(null)
  const [deleted, setDeleted] = useState(false)
  if (problem) return problem

  const picture = ({ poster }: StoredVideo) => <Thumb>{poster ? <img src={poster.srcSm ?? poster.src} alt="" loading="lazy" /> : <Film size={22} />}</Thumb>
  const toggle = async (video: StoredVideo) => {
    const status: Status = video.status === 'published' ? 'draft' : 'published'
    setBusy(video.id)
    setNoted(true)
    setDeleted(false)
    setTrouble(null)
    try {
      await setVideoStatus(video.id, status)
      setVideos((all) => all?.map((entry) => (entry.id === video.id ? { ...entry, status } : entry)))
    } catch (error) {
      setTrouble({ id: video.id, what: troubleOf(error) })
    }
    setBusy('')
  }

  const remove = async ({ id }: StoredVideo) => {
    setBusy(id)
    setNoted(true)
    setDeleted(false)
    setTrouble(null)
    try {
      await deleteVideo(id)
      setVideos((all) => all?.filter((entry) => entry.id !== id))
      setDeleted(true)
    } catch (error) {
      // Somebody else was faster.
      if (troubleOf(error) === 'gone') {
        setVideos((all) => all?.filter((entry) => entry.id !== id))
        setDeleted(true)
      } else setTrouble({ id, what: troubleOf(error) })
    }
    setSure(null)
    setBusy('')
  }
  /** With the newest list, or saving the order would undo what changed meanwhile. */
  const startOrdering = async () => {
    const now = await getAdminVideos().catch(() => null)
    if (now) setVideos(now)
    setOrdering(true)
  }
  if (ordering && videos) {
    return (
      <OrderList
        start={videos.map((video) => ({ id: video.id, name: pick(video.title), picture: picture(video), video }))}
        lead={a.videoOrderLead}
        onClose={() => setOrdering(false)}
        onSave={async (items) => {
          await saveVideoOrder(items.map(({ video }) => video.id))
          setVideos(items.map(({ video }) => video))
        }}
      />
    )
  }
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="h-display text-2xl sm:text-4xl">{a.nav.videos}</h1>
        <Link to="/admin/videos/new" className="btn btn-primary max-sm:w-full">
          <Plus size={20} /> {a.addVideo}
        </Link>
      </div>
      <p className="lead mt-3 max-w-3xl">{a.videosLead}</p>
      {!noted && <SavedNote />}
      {deleted && <DeletedNote onDone={() => setDeleted(false)} />}
      <HalfFilter count={(videos ?? []).filter(isHalf).length} />
      {!shown ? (
        <Waiting />
      ) : shown.length ? (
        <ul className="mt-5 grid gap-2.5">
          {shown.slice(0, limit).map((video) => {
            const name = pick(video.title)
            return (
              <li key={video.id} className="rounded-[6px] border border-ink/10 bg-card">
                <div className="flex items-center gap-1 pr-1.5 sm:pr-3">
                  <Link to={`/admin/videos/${video.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-2.5 transition-colors hover:text-accent sm:gap-5">
                    {picture(video)}
                    <span className="min-w-0 flex-1 py-1">
                      <span className="line-clamp-2 font-bold leading-snug sm:text-lg">{name}</span>
                      <span className="mt-0.5 block text-[15px] text-ink-muted">
                        {t.videos.kinds[video.kind]}
                        {!video.film && video.tiktokUrl && ' · TikTok'}
                        {video.film && video.duration && ` · ${video.duration}`}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                        {isHalf(video) && <span className="text-sm font-medium text-accent">{a.half}</span>}
                      </span>
                    </span>
                  </Link>
                  <ShowSwitch status={video.status} name={name} busy={busy === video.id} onPress={() => void toggle(video)} />
                  <DeleteSign label={a.deleteVideo} name={name} busy={busy === video.id} onPress={() => setSure(video.id)} />
                </div>
                {sure === video.id && (
                  <div className="border-t border-ink/10 px-4 py-3">
                    <DeleteSure question={a.deleteVideoSure} busy={busy === video.id} onDelete={() => void remove(video)} onCancel={() => setSure(null)} />
                  </div>
                )}
                {trouble?.id === video.id && (
                  <div className="px-4 pb-3">
                    <Wrong>{a.trouble[trouble.what]}</Wrong>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="lead mt-5 rounded-[6px] border border-dashed border-ink/20 px-6 py-14 text-center">{videos?.length ? a.nothing : a.noVideos}</p>
      )}
      {more && <MoreButton onPress={showMore} />}
      {(videos?.length ?? 0) > 1 && <OrderButton onPress={() => void startOrdering()} />}
    </div>
  )
}
