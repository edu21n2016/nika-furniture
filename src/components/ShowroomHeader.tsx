import type { Photo } from '../data/types'
import { Img } from './Img'
import { WoodFrame } from './wood/WoodFrame'

type Props = { title: string; lead: string; photo: Photo }

/** Top of the showroom: a framed photo with the title on smoked glass. */
export function ShowroomHeader({ title, lead, photo }: Props) {
  return (
    <header className="container-site pb-10 pt-[88px] lg:pt-24">
      <WoodFrame>
        <div className="relative flex min-h-[400px] flex-col flat:!min-h-[250px] justify-end bg-mist-deep lg:min-h-[clamp(300px,42svh,440px)]">
          <div className="glass-panel relative z-10 px-6 pb-8 pt-7 text-white sm:px-10 flat:!w-1/2 lg:flex lg:min-h-[clamp(300px,42svh,440px)] lg:w-[42%] lg:flex-col lg:justify-center lg:px-14 lg:py-8">
            <div key={title} className="animate-fade-up">
              <h1 className="h-display wood-light text-4xl sm:text-5xl flat:!text-3xl xl:text-6xl">{title}</h1>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white/90 sm:text-lg">{lead}</p>
            </div>
          </div>
          <Img key={photo.src} photo={photo} alt="" eager sizes="100vw" className="absolute inset-0 h-full w-full animate-fade-in object-cover" />
        </div>
      </WoodFrame>
    </header>
  )
}
