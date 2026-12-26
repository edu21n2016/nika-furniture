import { Img } from '../components/Img'
import { PageHeader } from '../components/SectionHeading'
import { SketchDesk } from '../components/SketchDesk'
import { Workbench } from '../components/Workbench'
import { brandMedia } from '../config/media'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'

export function About() {
  const { t } = useLanguage()
  usePageMeta(t.meta.about, t.about.lead)
  const boardsRef = useReveal<HTMLDivElement>()

  return (
    <>
      <PageHeader
        title={t.about.title}
        lead={t.about.lead}
        aside={
          <div className="relative mt-6 lg:mt-4">
            <span aria-hidden="true" className="picture-lamp" />
            <div className="media-frame aspect-[4/3] sm:aspect-video lg:aspect-auto lg:h-[clamp(20rem,calc(100svh-18rem),32rem)]">
              <Img photo={brandMedia.aboutTop} alt="" eager sizes="(min-width: 1024px) 50vw, 100vw" className="object-[50%_60%]" />
              <span aria-hidden="true" className="lamp-light" />
            </div>
          </div>
        }
      />

      <section className="pb-16 lg:pb-[70px]">
        <div className="container-site">
          <h2 className="h-display wood-text mb-8 text-center text-3xl sm:text-4xl lg:mb-6 lg:text-5xl">{t.about.storyTitle}</h2>
          <Workbench />
        </div>
      </section>

      {/* Mission, vision and people: three boards fixed over the edge of the photo. */}
      <section className="on-mist py-14 lg:py-[70px]">
        <div ref={boardsRef} className="container-site grid lg:grid-cols-[minmax(0,4.4fr)_minmax(0,7.6fr)]">
          <div className="media-frame aspect-[4/3] md:aspect-[2/1] lg:aspect-auto lg:min-h-[30rem]">
            <Img photo={brandMedia.aboutMain} alt="" sizes="(min-width: 1024px) 42vw, 100vw" className="object-[88%_50%] lg:absolute lg:inset-0" />
          </div>
          <div className="relative -mt-8 grid content-center gap-3 pl-4 sm:pl-10 lg:-ml-14 lg:mt-0 lg:gap-5 lg:py-10 lg:pl-0">
            <h2 className="sr-only">{t.about.valuesTitle}</h2>
            {t.about.values.map((value) => (
              <article key={value.title} className="value-board">
                <h3 className="text-2xl font-extrabold leading-tight lg:text-3xl">{value.title}</h3>
                <p className="leading-relaxed lg:text-lg lg:leading-relaxed">{value.text}</p>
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
