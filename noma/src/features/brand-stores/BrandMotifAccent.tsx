import React from 'react'
import type { BrandStore } from '../../types/commerce'
import { getBrandInitials } from './brandThemeUtils'

/**
 * Renders the vendor's chosen signature "Uniqueness Motif" across the top of their storefront
 * (e.g., gold hairline strips, editorial double-rule, custom ribbon bar, or monogram watermark).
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
        <div className="mt-[3px] h-[1px] w-full opacity-50" style={{ backgroundColor: accent }} />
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

  if (store.uniquenessMotif === 'atelier-framed-cards') {
    return (
      <div aria-hidden="true" className="w-full">
        <div className="h-[2px] w-full" style={{ backgroundColor: accent }} />
      </div>
    )
  }

  return null
}

export const BrandMonogramBackdrop: React.FC<{ store: BrandStore }> = ({ store }) => {
  if (store.uniquenessMotif !== 'monogram-watermark') return null
  const initials = getBrandInitials(store.name)
  const isDark = store.surfaceTone === 'noir-dark'
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 select-none overflow-hidden ${
        isDark ? 'opacity-[0.04]' : 'opacity-[0.035]'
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
