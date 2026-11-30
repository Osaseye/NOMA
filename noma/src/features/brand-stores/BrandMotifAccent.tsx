import React from 'react'
import type { BrandStore } from '../../types/commerce'
import { getBrandInitials, isDarkSurfaceTone } from './brandThemeUtils'

/**
 * Renders the vendor's chosen signature "Uniqueness Motif" across the top of their storefront.
 */
export const BrandMotifTopAccent: React.FC<{ store: BrandStore }> = ({ store }) => {
  const accent = store.accentColor || '#C89B3C'
  const primary = store.primaryColor || '#111827'

  if (store.uniquenessMotif === 'gold-hairline-strips') {
    return (
      <div aria-hidden="true" className="w-full">
        <div
          className="h-[3px] w-full"
          style={{
            background: `linear-gradient(90deg, ${accent} 0%, #FDE68A 50%, ${accent} 100%)`,
          }}
        />
        <div className="h-[1px] w-full opacity-40" style={{ backgroundColor: accent }} />
      </div>
    )
  }

  if (store.uniquenessMotif === 'editorial-double-rule') {
    return (
      <div aria-hidden="true" className="mx-auto w-full max-w-[1440px] px-4 pt-3 sm:px-6 lg:px-8">
        <div className="h-[2px] w-full" style={{ backgroundColor: primary }} />
        <div className="mt-[3px] h-[1px] w-full opacity-55" style={{ backgroundColor: accent }} />
      </div>
    )
  }

  if (store.uniquenessMotif === 'signature-ribbon-bar') {
    const label =
      store.ribbonText?.trim() ||
      `Official ${store.name} Storefront · Verified on Shop Noma`
    return (
      <div
        className="w-full px-4 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.12em]"
        style={{ backgroundColor: primary, color: '#FFFFFF' }}
      >
        <span
          className="mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle"
          style={{ backgroundColor: accent }}
        />
        <span>{label}</span>
      </div>
    )
  }

  if (store.uniquenessMotif === 'dual-tone-split-bar') {
    return (
      <div aria-hidden="true" className="flex h-[4px] w-full">
        <div className="w-2/3" style={{ backgroundColor: primary }} />
        <div className="w-1/3" style={{ backgroundColor: accent }} />
      </div>
    )
  }

  if (
    store.uniquenessMotif === 'atelier-framed-cards' ||
    store.uniquenessMotif === 'corner-crest-brackets' ||
    store.uniquenessMotif === 'botanical-arch-frame'
  ) {
    return (
      <div aria-hidden="true" className="w-full">
        <div className="h-[2px] w-full" style={{ backgroundColor: accent }} />
      </div>
    )
  }

  return null
}

export const BrandMonogramBackdrop: React.FC<{ store: BrandStore }> = ({ store }) => {
  const isDark = isDarkSurfaceTone(store.surfaceTone)

  if (store.uniquenessMotif === 'vertical-brand-spine') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 select-none lg:block ${
          isDark ? 'opacity-[0.07]' : 'opacity-[0.06]'
        }`}
        style={{ writingMode: 'vertical-rl' }}
      >
        <span
          className="text-5xl font-black uppercase tracking-[0.25em]"
          style={{ color: store.accentColor || store.primaryColor }}
        >
          {store.name}
        </span>
      </div>
    )
  }

  if (store.uniquenessMotif === 'corner-crest-brackets') {
    const color = store.accentColor || '#C89B3C'
    return (
      <>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-4 h-6 w-6 border-l-2 border-t-2 opacity-60"
          style={{ borderColor: color }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-4 h-6 w-6 border-r-2 border-t-2 opacity-60"
          style={{ borderColor: color }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 h-6 w-6 border-b-2 border-l-2 opacity-60"
          style={{ borderColor: color }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 right-4 h-6 w-6 border-b-2 border-r-2 opacity-60"
          style={{ borderColor: color }}
        />
      </>
    )
  }

  if (store.uniquenessMotif !== 'monogram-watermark') return null
  const initials = getBrandInitials(store.name)
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 select-none overflow-hidden ${
        isDark ? 'opacity-[0.045]' : 'opacity-[0.035]'
      }`}
    >
      <div className="grid h-full w-full -rotate-12 scale-125 grid-cols-6 gap-8 p-6">
        {Array.from({ length: 18 }).map((_, idx) => (
          <span
            key={idx}
            className="flex items-center justify-center text-4xl font-extrabold tracking-widest sm:text-5xl"
            style={{
              fontFamily: 'Georgia, serif',
              color: store.accentColor || '#111827',
            }}
          >
            {initials}
          </span>
        ))}
      </div>
    </div>
  )
}
