import { Img } from '../components/Img'
import { PageHeader, SectionHeading } from '../components/SectionHeading'
import { brandMedia } from '../config/media'
import { site } from '../config/site'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'
import { VisitSection } from './Home'

export function About() {
  const { t } = useLanguage()
  usePageMeta(t.meta.about, t.about.lead)
  const storyRef = useReveal<HTMLDivElement>()
  const valuesRef = useReveal<HTMLDivElement>()
  const processRef = useReveal<HTMLOListElement>()
  const years = new Date().getFullYear() - site.foundedYear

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

      {/* Story: photo pair beside the text. */}
      <section className="pb-20 sm:pb-28">
        <div ref={storyRef} className="container-site grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div className="grid grid-cols-5 gap-4">
            <div className="media-frame arch-sm col-span-3 aspect-[3/4]">
              <Img photo={brandMedia.aboutMain} alt="" sizes="(min-width: 1024px) 30vw, 60vw" />
            </div>
            <div className="col-span-2 flex flex-col gap-4 pt-16">
              <div className="media-frame aspect-[3/4]">
                <Img photo={brandMedia.aboutDetail} alt="" sizes="(min-width: 1024px) 20vw, 40vw" />
              </div>
              <div className="bg-brand p-5 text-white">
                <p className="text-5xl font-bold">{years}+</p>
                <p className="mt-1 text-sm text-white/80">{t.home.stats.years}</p>
              </div>
            </div>
          </div>
          <div>
            <h2 className="h-display wood-text text-4xl sm:text-5xl">{t.about.storyTitle}</h2>
            {t.about.story.map((paragraph) => (
              <p key={paragraph.slice(0, 24)} className="lead mt-6">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Mission, vision, people. */}
      <section className="section on-mist">
        <div className="container-site">
          <SectionHeading title={t.about.valuesTitle} />
          <div ref={valuesRef} className="grid gap-px border border-ink/10 bg-ink/10 md:grid-cols-3">
            {t.about.values.map((value) => (
              <article key={value.title} className="bg-card p-8 sm:p-10">
                <h3 className="h-title text-2xl">{value.title}</h3>
                <p className="mt-3 text-[15px] leading-7 text-ink-muted">{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Process. No bottom padding: the visit band below brings its own. */}
      <section className="pt-16 sm:pt-20 lg:pt-28">
        <div className="container-site">
          <SectionHeading title={t.about.processTitle} />
          <ol ref={processRef} className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.about.process.map((step, index) => (
              <li key={step.title}>
                <span className="text-3xl font-bold text-accent">{index + 1}</span>
                <h3 className="mt-4 text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-ink-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <VisitSection title={t.about.ctaTitle} lead={t.about.ctaLead} />
    </>
  )
}
