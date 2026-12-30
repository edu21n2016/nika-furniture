import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { addressLine, mapEmbed } from '../lib/contact'
import { slowLine } from '../lib/line'

/** The Google map, which is heavy: it comes when the visitor is close to it, and not on a very slow line, where the link beside it opens the map. Until it is loaded (or when it cannot load) the address stands in its place, not an empty box. */
export function ShopMap({ className = '' }: { className?: string }) {
  const { t, lang } = useLanguage()
  const site = useSite()
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    if (!ref.current || slowLine()) return undefined
    const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setNear(true), { rootMargin: '200px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={ref} className={`map-place ${className}`}>
      <p aria-hidden="true" className="flex items-center gap-2 px-6 font-semibold text-ink-soft">
        <MapPin size={22} className="shrink-0 text-accent" /> {addressLine(site, lang)}
      </p>
      {near && <iframe
        title={t.contactPage.visitTitle}
        src={mapEmbed(site)}
        referrerPolicy="no-referrer-when-downgrade"
        onLoad={() => setLoaded(true)}
        className={`map absolute inset-0 h-full w-full border-0 transition-opacity duration-500 ${loaded ? 'delay-700' : 'opacity-0'}`}
      />}
    </div>
  )
}
