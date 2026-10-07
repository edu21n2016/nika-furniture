import { Img } from '../components/Img'
import { PageHeader, SectionHeading } from '../components/SectionHeading'
import { brandMedia } from '../config/media'
import { site } from '../config/site'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'
import { VisitBand } from './Home'

export function About() {
  const { t } = useLanguage()
  usePageMeta(t.meta.about, t.about.lead)
  const storyRef = useReveal<HTMLDivElement>()
  const valuesRef = useReveal<HTMLDivElement>()
  const processRef = useReveal<HTMLOListElement>()
  const years = new Date().getFullYear() - site.foundedYear

  return (
    <>
      <PageHeader kicker={t.about.kicker} title={t.about.title} lead={t.about.lead} />

      {/* Story: photo pair beside the text. */}
      <section className="pb-20 sm:pb-28">
        <div ref={storyRef} className="container-site reveal grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div className="grid grid-cols-5 gap-4">
            <div className="media-frame col-span-3 aspect-[3/4]">
              <Img photo={brandMedia.aboutMain} alt="" sizes="(min-width: 1024px) 30vw, 60vw" />
            </div>
            <div className="col-span-2 flex flex-col gap-4 pt-16">
              <div className="media-frame aspect-[3/4]">
                <Img photo={brandMedia.aboutDetail} alt="" sizes="(min-width: 1024px) 20vw, 40vw" />
              </div>
              <div className="rounded-xl bg-brand p-5 text-white">
                <p className="font-display text-5xl font-medium">{years}+</p>
                <p className="mt-1 text-sm text-white/80">{t.home.stats.years}</p>
              </div>
            </div>
          </div>
          <div>
            <h2 className="h-display text-4xl sm:text-5xl">{t.about.storyTitle}</h2>
            {t.about.story.map((paragraph) => (
              <p key={paragraph.slice(0, 24)} className="lead mt-6">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Mission, vision, people. */}
      <section className="section bg-sand/60">
        <div className="container-site">
          <SectionHeading kicker={t.about.valuesKicker} title={t.about.valuesTitle} />
          <div ref={valuesRef} className="reveal grid gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 md:grid-cols-3">
            {t.about.values.map((value, index) => (
              <article key={value.title} className="bg-cream p-8 sm:p-10">
                <span className="text-xs tabular-nums text-brand">{String(index + 1).padStart(2, '0')}</span>
                <h3 className="mt-8 font-display text-3xl text-ink">{value.title}</h3>
                <p className="mt-3 text-[15px] leading-7 text-ink-muted">{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Process. No bottom padding: the visit band below brings its own. */}
      <section className="pt-16 sm:pt-20 lg:pt-28">
        <div className="container-site">
          <SectionHeading kicker={t.about.processKicker} title={t.about.processTitle} />
          <ol ref={processRef} className="reveal grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.about.process.map((step, index) => (
              <li key={step.title} className="border-t-2 border-ink pt-6">
                <span className="font-display text-5xl text-wood">{index + 1}</span>
                <h3 className="mt-4 text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-ink-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <VisitBand title={t.about.ctaTitle} lead={t.about.ctaLead} />
    </>
  )
}
