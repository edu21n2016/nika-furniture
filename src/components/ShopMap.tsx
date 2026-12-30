import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { mapEmbed } from '../lib/contact'

/** The Google map. Until it is loaded (or when it cannot load) the address stands in its place, not an empty box. */
export function ShopMap({ className = '' }: { className?: string }) {
  const { t, pick } = useLanguage()
  const site = useSite()
  const [loaded, setLoaded] = useState(false)
  return (
    <div className={`map-place ${className}`}>
      <p aria-hidden="true" className="flex items-center gap-2 px-6 font-semibold text-ink-soft">
        <MapPin size={22} className="shrink-0 text-accent" /> {pick(site.address)}
      </p>
      <iframe
        title={t.contactPage.visitTitle}
        src={mapEmbed(site)}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        onLoad={() => setLoaded(true)}
        className={`map absolute inset-0 h-full w-full border-0 transition-opacity duration-500 ${loaded ? 'delay-700' : 'opacity-0'}`}
      />
    </div>
  )
}
