import React from 'react'
import { SealCheck } from '@phosphor-icons/react'
import { ProductCard } from '../../components/commerce/ProductCard'
import type { BrandStore, Product } from '../../types/commerce'
import {
  getBrandInitials,
  type BrandThemeTokens,
} from './brandThemeUtils'

interface BrandHeroRendererProps {
  store: BrandStore
  storeProducts: Product[]
  brandTheme: BrandThemeTokens
  surface: {
    pageBg: string
    cardBg: string
    textPrimary: string
    textMuted: string
    borderHairline: string
    subtleSurface: string
  }
  headingStyle: React.CSSProperties
  renderSocialRow: (centered?: boolean) => React.ReactNode
}

export const BrandHeroRenderer: React.FC<BrandHeroRendererProps> = ({
  store,
  storeProducts,
  brandTheme,
  surface,
  headingStyle,
  renderSocialRow,
}) => {
  const stripColor = store.motifColor || store.accentColor || '#C89B3C'
  const heroProduct = storeProducts[0]
  const collageImages = (
    store.lookbookImages && store.lookbookImages.length > 0
      ? store.lookbookImages
      : storeProducts.slice(0, 3).map((p) => p.image)
  ).slice(0, 3)

  const renderLogo = (sizeClass = 'h-14 w-14 sm:h-16 sm:w-16', centered = false) =>
    store.logoUrl ? (
      <img
        src={store.logoUrl}
        alt={`${store.name} logo`}
        className={`${sizeClass} ${centered ? 'mx-auto' : 'shrink-0'} rounded-2xl border bg-white object-contain p-1.5 ${surface.borderHairline}`}
      />
    ) : (
      <div
        className={`${sizeClass} ${centered ? 'mx-auto' : 'shrink-0'} flex items-center justify-center rounded-2xl text-lg font-extrabold text-white`}
        style={{ backgroundColor: store.primaryColor }}
      >
        {getBrandInitials(store.name)}
      </div>
    )

  const renderBannerOrFallback = (aspectClass = 'aspect-[16/10]') =>
    store.bannerUrl ? (
      <div
        className={`overflow-hidden rounded-2xl border ${surface.borderHairline}`}
        style={{ borderColor: `${stripColor}55` }}
      >
        <img
          src={store.bannerUrl}
          alt={store.name}
          className={`${aspectClass} w-full object-cover`}
        />
      </div>
    ) : heroProduct ? (
      <div
        className={`overflow-hidden rounded-2xl border p-6 ${surface.borderHairline} ${surface.subtleSurface}`}
        style={{ borderColor: `${stripColor}55` }}
      >
        <img
          src={heroProduct.image}
          alt={heroProduct.name}
          className={`${aspectClass} w-full object-contain mix-blend-multiply`}
        />
      </div>
    ) : null

  const layout = store.heroLayout || 'split-editorial'

  // 1. Full-Bleed Atmospheric Banner (Left Text)
  if (layout === 'full-bleed-banner' && store.bannerUrl) {
    return (
      <div className="relative min-h-[340px] sm:min-h-[420px]">
        <img
          src={store.bannerUrl}
          alt={store.name}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
        <div className="relative z-10 mx-auto flex min-h-[340px] w-full max-w-[1440px] flex-col justify-end px-4 py-10 text-white sm:min-h-[420px] sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            {renderLogo('h-16 w-16')}
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/90">
                <SealCheck size={15} weight="fill" style={{ color: stripColor }} />
                <span>Official Brand Store on Shop Noma</span>
              </div>
              <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl lg:text-5xl" style={headingStyle}>
                {store.name}
              </h1>
              {store.tagline ? (
                <p className="mt-1.5 max-w-2xl text-sm text-white/85 sm:text-base">{store.tagline}</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 2. Full-Bleed Centered Cinema
  if (layout === 'full-bleed-centered' && store.bannerUrl) {
    return (
      <div className="relative min-h-[360px] sm:min-h-[450px]">
        <img
          src={store.bannerUrl}
          alt={store.name}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative z-10 mx-auto flex min-h-[360px] max-w-3xl flex-col items-center justify-center px-4 py-12 text-center text-white sm:min-h-[450px]">
          {renderLogo('h-14 w-14', true)}
          <div className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-white/85">
            <SealCheck size={14} weight="fill" style={{ color: stripColor }} />
            <span>Official Brand Atelier</span>
          </div>
          <h1 className="mt-2 text-4xl font-extrabold sm:text-6xl" style={headingStyle}>
            {store.name}
          </h1>
          {store.tagline ? (
            <p className="mt-3 max-w-xl text-sm text-white/85 sm:text-base">{store.tagline}</p>
          ) : null}
        </div>
      </div>
    )
  }

  // 3. Minimalist Centered Boutique
  if (layout === 'minimal-boutique') {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 sm:py-16">
        {renderLogo('h-16 w-16', true)}
        <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em]">
          <SealCheck size={15} weight="fill" style={{ color: stripColor }} />
          <span className={surface.textMuted}>Official Brand on Shop Noma</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl" style={headingStyle}>
          {store.name}
        </h1>
        {store.tagline ? (
          <p className={`mx-auto mt-3 max-w-xl text-sm sm:text-base ${surface.textMuted}`}>
            {store.tagline}
          </p>
        ) : null}
        {store.bio ? (
          <p className={`mx-auto mt-2 max-w-2xl text-xs leading-relaxed sm:text-sm ${surface.textMuted}`}>
            {store.bio}
          </p>
        ) : null}
        {renderSocialRow(true)}
      </div>
    )
  }

  // 4. Minimalist Left-Aligned Editorial
  if (layout === 'minimal-left-manifesto') {
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span className="h-[1.5px] w-10" style={{ backgroundColor: stripColor }} />
            <span className={`text-[10px] font-bold uppercase tracking-[0.22em] ${surface.textMuted}`}>
              Official Brand House
            </span>
          </div>
          <h1 className="mt-4 text-4xl font-extrabold sm:text-6xl" style={headingStyle}>
            {store.name}
          </h1>
          {store.tagline ? (
            <p className="mt-4 text-base font-medium sm:text-xl">{store.tagline}</p>
          ) : null}
          {store.bio ? (
            <p className={`mt-2 max-w-2xl text-xs leading-relaxed sm:text-sm ${surface.textMuted}`}>
              {store.bio}
            </p>
          ) : null}
          {renderSocialRow(false)}
        </div>
      </div>
    )
  }

  // 5. Editorial Magazine Cover
  if (layout === 'editorial-magazine-cover') {
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em]">
            <SealCheck size={14} weight="fill" style={{ color: stripColor }} />
            <span className={surface.textMuted}>Official Shop Noma Atelier</span>
          </div>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-6xl lg:text-7xl" style={headingStyle}>
            {store.name}
          </h1>
          {store.tagline ? (
            <p className={`mx-auto mt-3 max-w-2xl text-sm sm:text-lg ${surface.textMuted}`}>
              {store.tagline}
            </p>
          ) : null}
          {renderSocialRow(true)}
        </div>
        {store.bannerUrl ? (
          <div
            className={`mt-8 overflow-hidden rounded-2xl border ${surface.borderHairline}`}
            style={{ borderColor: `${stripColor}55` }}
          >
            <img src={store.bannerUrl} alt={store.name} className="max-h-[420px] w-full object-cover" />
          </div>
        ) : null}
      </div>
    )
  }

  // 6 & 7. Lookbook Collage (Left Text / Right Collage & Swapped Reversed)
  if (layout === 'lookbook-collage' || layout === 'lookbook-collage-reversed') {
    const isReversed = layout === 'lookbook-collage-reversed'
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className={`lg:col-span-5 ${isReversed ? 'lg:order-2' : 'lg:order-1'}`}>
            {renderLogo('h-14 w-14')}
            <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl" style={headingStyle}>
              {store.name}
            </h1>
            {store.tagline ? <p className="mt-3 text-base font-medium">{store.tagline}</p> : null}
            {store.bio ? (
              <p className={`mt-2 text-xs leading-relaxed sm:text-sm ${surface.textMuted}`}>{store.bio}</p>
            ) : null}
            {renderSocialRow(false)}
          </div>
          <div
            className={`grid grid-cols-3 gap-3 lg:col-span-7 ${
              isReversed ? 'lg:order-1' : 'lg:order-2'
            }`}
          >
            {collageImages.map((src, idx) => (
              <div
                key={idx}
                className={`overflow-hidden rounded-2xl border bg-[#F4F4F5] ${surface.borderHairline} ${
                  idx === 1 ? 'mt-5' : ''
                }`}
                style={{ borderColor: `${stripColor}40` }}
              >
                <img
                  src={src}
                  alt={`${store.name} lookbook ${idx + 1}`}
                  className="aspect-[3/4] w-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // 8. Asymmetric Spotlight (Text + Live Featured Product Card)
  if (layout === 'asymmetric-spotlight') {
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stripColor }} />
              <span className={surface.textMuted}>Signature Spotlight</span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl" style={headingStyle}>
              {store.name}
            </h1>
            {store.tagline ? (
              <p className="mt-3 max-w-xl text-base font-semibold">{store.tagline}</p>
            ) : null}
            {store.bio ? (
              <p className={`mt-2 max-w-xl text-xs leading-relaxed sm:text-sm ${surface.textMuted}`}>
                {store.bio}
              </p>
            ) : null}
            {renderSocialRow(false)}
          </div>
          <div className="lg:col-span-5">
            {heroProduct ? (
              <div className="mx-auto max-w-xs">
                <ProductCard product={heroProduct} index={0} brandTheme={brandTheme} />
              </div>
            ) : (
              renderBannerOrFallback('aspect-[4/3]')
            )}
          </div>
        </div>
      </div>
    )
  }

  // 9 & 10. Art Gallery Framed Hero (Normal & Swapped Reversed)
  if (layout === 'framed-gallery-hero' || layout === 'framed-gallery-reversed') {
    const isReversed = layout === 'framed-gallery-reversed'
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className={`lg:col-span-5 ${isReversed ? 'lg:order-2' : 'lg:order-1'}`}>
            <div
              className="mx-auto max-w-md border p-4 sm:p-6"
              style={{ borderColor: `${stripColor}85` }}
            >
              <div
                className="overflow-hidden border p-2"
                style={{ borderColor: `${stripColor}40` }}
              >
                {store.bannerUrl ? (
                  <img
                    src={store.bannerUrl}
                    alt={store.name}
                    className="aspect-[4/5] w-full object-cover"
                  />
                ) : heroProduct ? (
                  <img
                    src={heroProduct.image}
                    alt={heroProduct.name}
                    className="aspect-[4/5] w-full bg-[#F4F4F5] object-contain p-4 mix-blend-multiply"
                  />
                ) : (
                  <div className={`aspect-[4/5] w-full ${surface.subtleSurface}`} />
                )}
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em]">
                <span className={surface.textMuted}>{store.name}</span>
                <span style={{ color: stripColor }}>EXHIBITION</span>
              </div>
            </div>
          </div>

          <div className={`lg:col-span-7 ${isReversed ? 'lg:order-1' : 'lg:order-2'}`}>
            <div className="flex items-center gap-3">
              {renderLogo('h-12 w-12')}
              <span className={`text-[10px] font-bold uppercase tracking-[0.22em] ${surface.textMuted}`}>
                Curated Art Boutique
              </span>
            </div>
            <h1 className="mt-5 text-3xl font-extrabold sm:text-5xl" style={headingStyle}>
              {store.name}
            </h1>
            {store.tagline ? (
              <p className="mt-3 max-w-xl text-base font-medium sm:text-lg">{store.tagline}</p>
            ) : null}
            {store.bio ? (
              <p className={`mt-2 max-w-xl text-xs leading-relaxed sm:text-sm ${surface.textMuted}`}>
                {store.bio}
              </p>
            ) : null}
            {renderSocialRow(false)}
          </div>
        </div>
      </div>
    )
  }

  // 11. Floating Card Overlap
  if (layout === 'floating-card-overlap') {
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="relative">
          <div className="overflow-hidden rounded-3xl">
            {store.bannerUrl ? (
              <img
                src={store.bannerUrl}
                alt={store.name}
                className="h-[260px] w-full object-cover sm:h-[360px]"
              />
            ) : (
              <div
                className="h-[220px] w-full sm:h-[280px]"
                style={{
                  background: `linear-gradient(135deg, ${store.primaryColor}, ${stripColor})`,
                }}
              />
            )}
          </div>
          <div
            className={`relative z-10 mx-4 -mt-16 rounded-2xl border p-6 shadow-lg sm:mx-8 sm:max-w-xl sm:p-7 ${surface.cardBg} ${surface.borderHairline}`}
            style={{ borderTop: `2px solid ${stripColor}` }}
          >
            <div className="flex items-center gap-3">
              {renderLogo('h-12 w-12')}
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-[0.18em] ${surface.textMuted}`}>
                  Official Brand Storefront
                </p>
                <h1 className="text-2xl font-extrabold sm:text-3xl" style={headingStyle}>
                  {store.name}
                </h1>
              </div>
            </div>
            {store.tagline ? <p className="mt-3 text-sm font-medium">{store.tagline}</p> : null}
            {renderSocialRow(false)}
          </div>
        </div>
      </div>
    )
  }

  // 12. 3-Column Triptych Runway
  if (layout === 'triptych-showcase') {
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end" style={{ borderColor: `${stripColor}45` }}>
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-[0.22em] ${surface.textMuted}`}>
              Runway Collection
            </p>
            <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl" style={headingStyle}>
              {store.name}
            </h1>
          </div>
          {store.tagline ? (
            <p className={`max-w-md text-xs sm:text-right sm:text-sm ${surface.textMuted}`}>
              {store.tagline}
            </p>
          ) : null}
        </div>
        {collageImages.length > 0 ? (
          <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-5">
            {collageImages.map((src, idx) => (
              <div
                key={idx}
                className={`overflow-hidden rounded-xl border bg-[#F4F4F5] ${surface.borderHairline}`}
              >
                <img
                  src={src}
                  alt={`${store.name} panel ${idx + 1}`}
                  className="aspect-[3/4] w-full object-cover"
                />
              </div>
            ))}
          </div>
        ) : null}
        {renderSocialRow(false)}
      </div>
    )
  }

  // 13. Duotone Split Color Band
  if (layout === 'duotone-split-band') {
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 overflow-hidden rounded-3xl lg:grid-cols-12">
          <div
            className="flex flex-col justify-center p-8 text-white sm:p-10 lg:col-span-6"
            style={{ backgroundColor: store.primaryColor }}
          >
            <div className="h-[2px] w-12" style={{ backgroundColor: stripColor }} />
            <h1 className="mt-5 text-3xl font-extrabold sm:text-5xl" style={headingStyle}>
              {store.name}
            </h1>
            {store.tagline ? <p className="mt-3 text-sm text-white/85 sm:text-base">{store.tagline}</p> : null}
            {store.bio ? (
              <p className="mt-2 text-xs leading-relaxed text-white/70 sm:text-sm">{store.bio}</p>
            ) : null}
          </div>
          <div className="lg:col-span-6">
            {store.bannerUrl ? (
              <img
                src={store.bannerUrl}
                alt={store.name}
                className="h-full min-h-[260px] w-full object-cover"
              />
            ) : heroProduct ? (
              <div className="flex h-full min-h-[260px] items-center justify-center bg-[#F4F4F5] p-8">
                <img
                  src={heroProduct.image}
                  alt={heroProduct.name}
                  className="max-h-72 object-contain mix-blend-multiply"
                />
              </div>
            ) : (
              <div className="h-full min-h-[260px]" style={{ backgroundColor: `${stripColor}22` }} />
            )}
          </div>
        </div>
        {renderSocialRow(false)}
      </div>
    )
  }

  // 14. Ultra-Compact Boutique Strip (Catalog Starts Immediately Above the Fold)
  if (layout === 'compact-strip-header') {
    return (
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            {renderLogo('h-12 w-12')}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold sm:text-2xl" style={headingStyle}>
                  {store.name}
                </h1>
                <SealCheck size={16} weight="fill" style={{ color: stripColor }} />
              </div>
              {store.tagline ? (
                <p className={`text-xs sm:text-sm ${surface.textMuted}`}>{store.tagline}</p>
              ) : null}
            </div>
          </div>
          <div className="shrink-0">{renderSocialRow(false)}</div>
        </div>
      </div>
    )
  }

  // 15 & 16. Split Editorial (Left Text / Right Photo & Swapped Reversed)
  const isSplitReversed = layout === 'split-editorial-reversed'
  return (
    <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div
          className={`${store.bannerUrl || heroProduct ? 'lg:col-span-7' : 'lg:col-span-10'} ${
            isSplitReversed ? 'lg:order-2' : 'lg:order-1'
          }`}
        >
          <div className="flex items-center gap-4">
            {renderLogo('h-14 w-14 sm:h-16 sm:w-16')}
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em]">
                <SealCheck size={15} weight="fill" style={{ color: stripColor }} />
                <span className={surface.textMuted}>Official Brand Store</span>
              </div>
              <h1 className="mt-0.5 text-2xl font-extrabold sm:text-4xl" style={headingStyle}>
                {store.name}
              </h1>
            </div>
          </div>
          {store.tagline ? (
            <p className="mt-4 max-w-2xl text-base font-semibold sm:text-lg">{store.tagline}</p>
          ) : null}
          {store.bio ? (
            <p className={`mt-2 max-w-2xl text-xs leading-relaxed sm:text-sm ${surface.textMuted}`}>
              {store.bio}
            </p>
          ) : null}
          {renderSocialRow(false)}
        </div>
        {store.bannerUrl || heroProduct ? (
          <div className={`lg:col-span-5 ${isSplitReversed ? 'lg:order-1' : 'lg:order-2'}`}>
            {renderBannerOrFallback('aspect-[16/10]')}
          </div>
        ) : null}
      </div>
    </div>
  )
}
