import type { Photo } from '../data/types'
import { Img } from './Img'
import { WoodFrame } from './wood/WoodFrame'

type Props = { title: string; lead: string; photo: Photo }

/** Top of the showroom: the title carved into a wooden panel, joined to a framed photo. */
export function ShowroomHeader({ title, lead, photo }: Props) {
  return (
    <header className="container-site pb-10 pt-[88px] sm:pb-14 lg:pt-24">
      <WoodFrame>
        <div className="flex flex-col-reverse lg:grid lg:min-h-[440px] lg:grid-cols-[1fr_1.35fr]">
          <div className="wood-panel flex flex-col justify-end px-6 pb-8 pt-7 text-white sm:px-10 sm:py-12 lg:px-14 lg:py-14">
            <div key={title} className="animate-fade-up">
              <h1 className="h-display carved text-4xl font-extrabold sm:text-5xl xl:text-6xl">{title}</h1>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white/90 sm:text-lg">{lead}</p>
            </div>
          </div>
          <div className="relative min-h-[230px] overflow-hidden bg-mist-deep sm:min-h-[340px]">
            <Img key={photo.src} photo={photo} alt="" eager sizes="(min-width: 1024px) 58vw, 100vw" className="absolute inset-0 h-full w-full animate-fade-in object-cover" />
          </div>
        </div>
      </WoodFrame>
    </header>
  )
}
