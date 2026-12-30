import { useEffect, useRef } from 'react'
import { Img } from '../components/Img'
import { SketchDesk } from '../components/SketchDesk'
import { Workbench } from '../components/Workbench'
import { brandMedia } from '../config/media'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'
import { playInView } from '../lib/playInView'

export function About() {
  const { t } = useLanguage()
  usePageMeta(t.meta.about, t.about.lead)
  const boardsRef = useRef<HTMLDivElement>(null)

  // The three boards slide into place, one after the other.
  useEffect(() => {
    const boards = boardsRef.current
    if (!boards) return undefined
    const frames = [{ opacity: 0, transform: 'translateX(56px)' }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: 'none' }]
    return playInView(boards, [...boards.querySelectorAll('.value-board')].map((element, index) => ({ element, frames, delay: index * 180, time: 650 })))
  }, [])

  return (
    <>
      {/* The maker at work. The photo melts into the page on the side of the words. */}
      <header className="container-site pt-[92px] lg:pt-[108px]">
        <div className="maker">
          <div className="maker-photo">
            <Img photo={brandMedia.aboutTop} alt={t.about.kitchenPhoto} eager sizes="(min-width: 1024px) 70vw, 100vw" />
          </div>
          <div className="relative -mt-9 animate-fade-up sm:-mt-8 lg:mt-0 lg:w-[46%] flat:!mt-0 flat:!w-[46%]">
            <h1 className="h-display wood-text text-[2.6rem] sm:text-6xl xl:text-7xl lg:[&:lang(am)]:text-[3.2rem] xl:[&:lang(am)]:text-[3.8rem] flat:!text-4xl">{t.about.title}</h1>
            <p className="lead mt-5 max-w-xl lg:max-w-[21rem] xl:max-w-md flat:!mt-3 flat:!max-w-[17.5rem] flat:!text-[15px]">{t.about.lead}</p>
          </div>
        </div>
      </header>

      <section className="py-14 lg:pb-[70px] lg:pt-12">
        <div className="container-site">
          <h2 className="h-display wood-text mb-8 text-center text-3xl sm:text-4xl lg:mb-6 lg:text-5xl">{t.about.storyTitle}</h2>
          <Workbench />
        </div>
      </section>

      {/* Mission, vision and people: three boards fixed over the edge of the photo. */}
      <section className="on-mist overflow-x-clip py-14 lg:py-[70px]">
        <div className="container-site grid lg:grid-cols-[minmax(0,4.4fr)_minmax(0,7.6fr)]">
          <div className="media-frame aspect-[4/3] md:aspect-[2/1] lg:aspect-auto lg:min-h-[30rem]">
            <Img photo={brandMedia.aboutMain} alt={t.about.workshopPhoto} sizes="(min-width: 1024px) 42vw, 100vw" className="object-[50%_35%] lg:absolute lg:inset-0" />
          </div>
          <div ref={boardsRef} className="relative -mt-8 grid content-center gap-3 pl-4 sm:pl-10 lg:-ml-14 lg:mt-0 lg:gap-5 lg:py-10 lg:pl-0">
            <h2 className="sr-only">{t.about.valuesTitle}</h2>
            {t.about.values.map((value) => (
              <article key={value.title} className="value-board">
                <h3 className="text-2xl font-extrabold leading-tight lg:text-3xl">{value.title}</h3>
                <p className="leading-relaxed [text-wrap:pretty] lg:text-lg lg:leading-relaxed">{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-[70px]">
        <div className="container-site">
          <SketchDesk />
        </div>
      </section>
    </>
  )
}
