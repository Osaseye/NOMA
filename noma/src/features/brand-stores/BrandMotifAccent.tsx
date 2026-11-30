import React from 'react'
import type { BrandStore } from '../../types/commerce'
import { getBrandInitials, isDarkSurfaceTone } from './brandThemeUtils'

/**
 * Renders the vendor's chosen signature "Uniqueness Motif" across the top of their storefront.
 * Honors custom `store.motifColor` (falling back to `store.accentColor`) so vendors can freely
 * style their strips, hairlines, and frames.
 */
export const BrandMotifTopAccent: React.FC<{ store: BrandStore }> = ({ store }) => {
  const strip = store.motifColor || store.accentColor || '#C89B3C'
  const primary = store.primaryColor || '#111827'
  const isDark = isDarkSurfaceTone(store.surfaceTone)
  const motif = store.uniquenessMotif

  if (motif === 'headline-strips' || motif === 'signature-ribbon-bar') {
    const label = store.ribbonText?.trim() || `${store.name} · Official Storefront`
    return (
      <div className="w-full">
        <div className="h-[2px] w-full" style={{ backgroundColor: strip }} />
        <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-4 px-4 py-2 sm:px-6 lg:px-8">
          <span className="h-[1px] flex-1 opacity-40" style={{ backgroundColor: strip }} />
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: isDark ? strip : primary }}
          >
            {label}
          </span>
          <span className="h-[1px] flex-1 opacity-40" style={{ backgroundColor: strip }} />
        </div>
        <div className="h-[1px] w-full opacity-25" style={{ backgroundColor: strip }} />
      </div>
    )
  }

  if (motif === 'gold-hairline-strips') {
    return (
      <div aria-hidden="true" className="w-full">
        <div
          className="h-[2px] w-full"
          style={{
            background: `linear-gradient(90deg, ${strip} 0%, #FFFFFF88 50%, ${strip} 100%)`,
          }}
        />
        <div className="mt-[2px] h-[1px] w-full opacity-45" style={{ backgroundColor: strip }} />
      </div>
    )
  }

  if (motif === 'editorial-double-rule') {
    return (
      <div aria-hidden="true" className="mx-auto w-full max-w-[1440px] px-4 pt-3 sm:px-6 lg:px-8">
        <div className="h-[1.5px] w-full" style={{ backgroundColor: strip }} />
        <div className="mt-[3px] h-[1px] w-full opacity-45" style={{ backgroundColor: strip }} />
      </div>
    )
  }

  if (motif === 'dual-tone-split-bar') {
    return (
      <div aria-hidden="true" className="flex h-[2.5px] w-full">
        <div className="w-2/3" style={{ backgroundColor: primary }} />
        <div className="w-1/3" style={{ backgroundColor: strip }} />
      </div>
    )
  }

  if (motif === 'horizon-tick-rule') {
    return (
      <div
        aria-hidden="true"
        className="mx-auto flex w-full max-w-[1440px] items-center gap-3 px-4 pt-3 sm:px-6 lg:px-8"
      >
        <div className="h-[1px] flex-1 opacity-45" style={{ backgroundColor: strip }} />
        <span
          className="inline-block h-1.5 w-1.5 rotate-45"
          style={{ backgroundColor: strip }}
        />
        <div className="h-[1px] flex-1 opacity-45" style={{ backgroundColor: strip }} />
      </div>
    )
  }

  if (motif === 'linen-divider-stitch') {
    return (
      <div aria-hidden="true" className="mx-auto w-full max-w-[1440px] px-4 pt-3 sm:px-6 lg:px-8">
        <div
          className="w-full border-t border-dashed opacity-70"
          style={{ borderColor: strip }}
        />
      </div>
    )
  }

  if (
    motif === 'atelier-framed-cards' ||
    motif === 'gallery-passepartout' ||
    motif === 'floating-border-inset' ||
    motif === 'minimal-hairline-grid' ||
    motif === 'corner-crest-brackets' ||
    motif === 'botanical-arch-frame' ||
    motif === 'editorial-index-numbers'
  ) {
    return (
      <div aria-hidden="true" className="w-full">
        <div className="h-[1.5px] w-full opacity-80" style={{ backgroundColor: strip }} />
      </div>
    )
  }

  return null
}

export const BrandMonogramBackdrop: React.FC<{ store: BrandStore }> = ({ store }) => {
  const isDark = isDarkSurfaceTone(store.surfaceTone)
  const strip = store.motifColor || store.accentColor || '#C89B3C'
  const motif = store.uniquenessMotif

  if (motif === 'vertical-brand-spine') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 select-none lg:block ${
          isDark ? 'opacity-[0.08]' : 'opacity-[0.065]'
        }`}
        style={{ writingMode: 'vertical-rl' }}
      >
        <span
          className="text-4xl font-bold uppercase tracking-[0.3em]"
          style={{ color: strip }}
        >
          {store.name}
        </span>
      </div>
    )
  }

  if (motif === 'corner-crest-brackets') {
    return (
      <>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-4 h-5 w-5 border-l border-t opacity-70"
          style={{ borderColor: strip }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-4 h-5 w-5 border-r border-t opacity-70"
          style={{ borderColor: strip }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 h-5 w-5 border-b border-l opacity-70"
          style={{ borderColor: strip }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 right-4 h-5 w-5 border-b border-r opacity-70"
          style={{ borderColor: strip }}
        />
      </>
    )
  }

  if (motif === 'floating-border-inset' || motif === 'gallery-passepartout') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-xl border opacity-35 sm:inset-5"
        style={{ borderColor: strip }}
      />
    )
  }

  if (motif === 'minimal-hairline-grid') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: `linear-gradient(to right, ${strip} 1px, transparent 1px), linear-gradient(to bottom, ${strip} 1px, transparent 1px)`,
          backgroundSize: '48px 48px',
        }}
      />
    )
  }

  if (motif !== 'monogram-watermark') return null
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
              color: strip,
            }}
          >
            {initials}
          </span>
        ))}
      </div>
    </div>
  )
}
