import React, { useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle,
  Globe,
  InstagramLogo,
  MagnifyingGlass,
  MapPin,
  SealCheck,
  Storefront,
  TiktokLogo,
  WhatsappLogo,
} from '@phosphor-icons/react'
import { ProductCard } from '../../components/commerce/ProductCard'
import {
  BrandMonogramBackdrop,
  BrandMotifTopAccent,
} from '../../features/brand-stores/BrandMotifAccent'
import {
  buildBrandThemeTokens,
  getBrandHeadingStyle,
  getBrandInitials,
  getBrandSurfaceClasses,
  isDarkSurfaceTone,
} from '../../features/brand-stores/brandThemeUtils'
import { brandStoreService } from '../../services/firebase/brandStoreService'
import { useBrandStoreStore } from '../../store/brandStoreStore'
import { useProductStore } from '../../store/productStore'
import type { BrandStore } from '../../types/commerce'

function buildInstagramUrl(handle?: string): string | null {
  if (!handle?.trim()) return null
  const clean = handle.trim()
  if (/^https?:\/\//i.test(clean)) return clean
  return `https://instagram.com/${clean.replace(/^@/, '')}`
}

function buildTikTokUrl(handle?: string): string | null {
  if (!handle?.trim()) return null
  const clean = handle.trim()
  if (/^https?:\/\//i.test(clean)) return clean
  return `https://tiktok.com/@${clean.replace(/^@/, '')}`
}

function buildWhatsAppUrl(phone?: string, brandName?: string): string | null {
  if (!phone?.trim()) return null
  const digits = phone.replace(/\D/g, '')
  if (!digits) return null
  const normalized = digits.startsWith('0') ? `234${digits.slice(1)}` : digits
  return `https://wa.me/${normalized}?text=${encodeURIComponent(
    `Hello ${brandName || 'there'}, I'm browsing your official storefront on Shop Noma.`,
  )}`
}

export const BrandStorePage: React.FC = () => {
  const { storeSlug = '' } = useParams<{ storeSlug: string }>()
  const { stores, loaded } = useBrandStoreStore()
  const { products, categories } = useProductStore()

  const storeFromMemory = useMemo(
    () => stores.find((s) => s.slug.toLowerCase() === storeSlug.toLowerCase()),
    [stores, storeSlug],
  )

  const [remoteLookup, setRemoteLookup] = useState<{
    slug: string
    store: BrandStore | null
  } | null>(null)

  useEffect(() => {
    if (!storeSlug || storeFromMemory) return
    let active = true
    brandStoreService
      .getBySlug(storeSlug)
      .then((res) => {
        if (active) setRemoteLookup({ slug: storeSlug, store: res })
      })
      .catch(() => {
        if (active) setRemoteLookup({ slug: storeSlug, store: null })
      })
    return () => {
      active = false
    }
  }, [storeSlug, storeFromMemory])

  const hasResolvedRemote = remoteLookup?.slug === storeSlug
  const store = storeFromMemory || (hasResolvedRemote ? remoteLookup.store : null)
  const fetching = Boolean(storeSlug) && !storeFromMemory && !hasResolvedRemote

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const storeProducts = useMemo(() => {
    if (!store) return []
    const featuredIds = new Set(store.featuredProductIds || [])
    const brandLower = store.name.trim().toLowerCase()

    return products.filter((p) => {
      if (p.brandStoreSlug && p.brandStoreSlug.toLowerCase() === store.slug.toLowerCase()) {
        return true
      }
      if (featuredIds.has(p.id)) return true
      if (store.supplierId && p.supplierId && p.supplierId === store.supplierId) return true
      if (
        p.brand &&
        p.brand.trim().toLowerCase() === brandLower &&
        brandLower !== 'noma' &&
        brandLower !== 'noma select'
      ) {
        return true
      }
      return false
    })
  }, [products, store])

  const storeCategoryPills = useMemo(() => {
    const ids = Array.from(new Set(storeProducts.map((p) => p.category)))
    return ids.map((id) => {
      const cat = categories.find((c) => c.id === id)
      return { id, label: cat?.label || id.replace(/-/g, ' ') }
    })
  }, [storeProducts, categories])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return storeProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.subCategory || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      )
    })
  }, [storeProducts, selectedCategory, searchQuery])

  if (!store && (!loaded || fetching)) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-white px-4">
        <p className="text-sm font-medium text-slate-500">Loading storefront...</p>
      </div>
    )
  }

  if (!store) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-white px-4 py-16 text-center">
        <Storefront size={36} className="text-slate-300" />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950">
          Storefront Not Found
        </h1>
        <p className="mt-2 max-w-md text-sm text-slate-500">
          We couldn&apos;t find an active Shop Noma brand storefront at{' '}
          <span className="font-semibold text-slate-800">/store/{storeSlug}</span>.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/catalog"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>Explore Shop Noma</span>
          </Link>
          <Link
            to="/sell"
            className="inline-flex h-10 items-center rounded-full border border-slate-200 px-5 text-xs font-semibold text-slate-800 hover:border-slate-950"
          >
            Open Your Brand Store
          </Link>
        </div>
      </div>
    )
  }

  const surface = getBrandSurfaceClasses(store.surfaceTone)
  const headingStyle = getBrandHeadingStyle(store.typographyStyle)
  const isDark = isDarkSurfaceTone(store.surfaceTone)
  const igHref = buildInstagramUrl(store.instagramHandle)
  const tiktokHref = buildTikTokUrl(store.tiktokHandle)
  const waHref = buildWhatsAppUrl(store.whatsappNumber, store.name)
  const brandTheme = buildBrandThemeTokens(store)
  const highlights = (store.brandHighlights || []).filter(Boolean)
  const heroProduct = storeProducts[0]

  const renderSocialRow = (centered = false) => (
    <div
      className={`mt-5 flex flex-wrap items-center gap-4 text-xs ${
        centered ? 'justify-center' : ''
      }`}
    >
      {store.location ? (
        <span className={`inline-flex items-center gap-1 ${surface.textMuted}`}>
          <MapPin size={14} />
          {store.location}
        </span>
      ) : null}
      {igHref ? (
        <a
          href={igHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold hover:underline"
          style={{ color: isDark ? store.accentColor : store.primaryColor }}
        >
          <InstagramLogo size={15} />
          <span>{store.instagramHandle}</span>
        </a>
      ) : null}
      {tiktokHref ? (
        <a
          href={tiktokHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold hover:underline"
          style={{ color: isDark ? store.accentColor : store.primaryColor }}
        >
          <TiktokLogo size={15} />
          <span>{store.tiktokHandle}</span>
        </a>
      ) : null}
      {store.websiteUrl ? (
        <a
          href={
            /^https?:\/\//i.test(store.websiteUrl)
              ? store.websiteUrl
              : `https://${store.websiteUrl}`
          }
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1 font-semibold hover:underline ${surface.textMuted}`}
        >
          <Globe size={14} />
          <span>Website</span>
        </a>
      ) : null}
      {waHref ? (
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
        >
          <WhatsappLogo size={15} weight="fill" />
          <span>WhatsApp Brand</span>
        </a>
      ) : null}
    </div>
  )

  return (
    <div
      className={`min-h-screen pb-20 ${surface.pageBg}`}
      style={
        {
          '--brand-primary': store.primaryColor || '#111827',
          '--brand-accent': store.accentColor || '#C89B3C',
        } as React.CSSProperties
      }
    >
      <Helmet>
        <title>{`${store.name} — Official Brand Store | Shop Noma`}</title>
        <meta
          name="description"
          content={store.tagline || store.bio || `Shop ${store.name} on Shop Noma.`}
        />
      </Helmet>

      {/* Signature Uniqueness Motif Top Accent */}
      <BrandMotifTopAccent store={store} />

      {/* Storefront Hero Section (6 Creative Layout Templates) */}
      <section className={`relative overflow-hidden border-b ${surface.borderHairline}`}>
        <BrandMonogramBackdrop store={store} />

        {store.heroLayout === 'full-bleed-banner' && store.bannerUrl ? (
          <div className="relative min-h-[320px] sm:min-h-[400px]">
            <img
              src={store.bannerUrl}
              alt={store.name}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
            <div className="relative z-10 mx-auto flex min-h-[320px] w-full max-w-[1440px] flex-col justify-end px-4 py-10 text-white sm:min-h-[400px] sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-4">
                {store.logoUrl ? (
                  <img
                    src={store.logoUrl}
                    alt={`${store.name} logo`}
                    className="h-16 w-16 rounded-2xl border border-white/25 bg-white object-contain p-1.5 shadow-md"
                  />
                ) : (
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-2xl text-xl font-extrabold text-white shadow-md"
                    style={{ backgroundColor: store.primaryColor }}
                  >
                    {getBrandInitials(store.name)}
                  </div>
                )}

                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/90">
                    <SealCheck size={15} weight="fill" style={{ color: store.accentColor }} />
                    <span>Official Brand Store on Shop Noma</span>
                  </div>
                  <h1
                    className="mt-1 text-3xl font-extrabold sm:text-4xl lg:text-5xl"
                    style={headingStyle}
                  >
                    {store.name}
                  </h1>
                  {store.tagline ? (
                    <p className="mt-1.5 max-w-2xl text-sm text-white/85 sm:text-base">
                      {store.tagline}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ) : store.heroLayout === 'editorial-magazine-cover' ? (
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em]">
                <SealCheck size={14} weight="fill" style={{ color: store.accentColor }} />
                <span className={surface.textMuted}>Official Shop Noma Atelier</span>
              </div>
              <h1
                className="mt-3 text-4xl font-extrabold sm:text-6xl lg:text-7xl"
                style={headingStyle}
              >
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
                style={{ borderColor: `${store.accentColor}66` }}
              >
                <img
                  src={store.bannerUrl}
                  alt={store.name}
                  className="max-h-[420px] w-full object-cover"
                />
              </div>
            ) : null}
          </div>
        ) : store.heroLayout === 'lookbook-collage' ? (
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                {store.logoUrl ? (
                  <img
                    src={store.logoUrl}
                    alt={store.name}
                    className={`h-14 w-14 rounded-2xl border bg-white object-contain p-1.5 ${surface.borderHairline}`}
                  />
                ) : null}
                <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl" style={headingStyle}>
                  {store.name}
                </h1>
                {store.tagline ? (
                  <p className="mt-3 text-base font-medium">{store.tagline}</p>
                ) : null}
                {store.bio ? (
                  <p className={`mt-2 text-xs leading-relaxed sm:text-sm ${surface.textMuted}`}>
                    {store.bio}
                  </p>
                ) : null}
                {renderSocialRow(false)}
              </div>
              <div className="grid grid-cols-3 gap-3 lg:col-span-7">
                {(store.lookbookImages && store.lookbookImages.length > 0
                  ? store.lookbookImages
                  : storeProducts.slice(0, 3).map((p) => p.image)
                )
                  .slice(0, 3)
                  .map((src, idx) => (
                    <div
                      key={idx}
                      className={`overflow-hidden rounded-2xl border bg-[#F4F4F5] ${surface.borderHairline} ${
                        idx === 1 ? 'mt-5' : ''
                      }`}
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
        ) : store.heroLayout === 'asymmetric-spotlight' ? (
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: store.accentColor }}
                  />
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
                    <ProductCard product={heroProduct} brandTheme={brandTheme} />
                  </div>
                ) : store.bannerUrl ? (
                  <img
                    src={store.bannerUrl}
                    alt={store.name}
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                ) : null}
              </div>
            </div>
          </div>
        ) : store.heroLayout === 'minimal-boutique' ? (
          <div className="relative z-10 mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 sm:py-16">
            {store.logoUrl ? (
              <img
                src={store.logoUrl}
                alt={`${store.name} logo`}
                className={`mx-auto h-16 w-16 rounded-2xl border bg-white object-contain p-1.5 ${surface.borderHairline}`}
              />
            ) : (
              <div
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-xl font-extrabold text-white"
                style={{ backgroundColor: store.primaryColor }}
              >
                {getBrandInitials(store.name)}
              </div>
            )}

            <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em]">
              <SealCheck size={15} weight="fill" style={{ color: store.accentColor }} />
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
        ) : (
          /* Default: split-editorial */
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className={store.bannerUrl ? 'lg:col-span-7' : 'lg:col-span-10'}>
                <div className="flex items-center gap-4">
                  {store.logoUrl ? (
                    <img
                      src={store.logoUrl}
                      alt={`${store.name} logo`}
                      className={`h-14 w-14 shrink-0 rounded-2xl border bg-white object-contain p-1.5 sm:h-16 sm:w-16 ${surface.borderHairline}`}
                    />
                  ) : (
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white sm:h-16 sm:w-16"
                      style={{ backgroundColor: store.primaryColor }}
                    >
                      {getBrandInitials(store.name)}
                    </div>
                  )}
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em]">
                      <SealCheck size={15} weight="fill" style={{ color: store.accentColor }} />
                      <span className={surface.textMuted}>Official Brand Store</span>
                    </div>
                    <h1 className="mt-0.5 text-2xl font-extrabold sm:text-4xl" style={headingStyle}>
                      {store.name}
                    </h1>
                  </div>
                </div>

                {store.tagline ? (
                  <p className="mt-4 max-w-2xl text-base font-semibold sm:text-lg">
                    {store.tagline}
                  </p>
                ) : null}

                {store.bio ? (
                  <p className={`mt-2 max-w-2xl text-xs leading-relaxed sm:text-sm ${surface.textMuted}`}>
                    {store.bio}
                  </p>
                ) : null}

                {renderSocialRow(false)}
              </div>

              {store.bannerUrl ? (
                <div className="lg:col-span-5">
                  <div
                    className={`overflow-hidden rounded-2xl border ${surface.borderHairline}`}
                    style={
                      store.uniquenessMotif === 'gold-hairline-strips' ||
                      store.uniquenessMotif === 'atelier-framed-cards'
                        ? { borderColor: store.accentColor }
                        : undefined
                    }
                  >
                    <img
                      src={store.bannerUrl}
                      alt={`${store.name} showcase`}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </section>

      {/* Brand Highlights / Promises Strip */}
      {highlights.length > 0 ? (
        <section className={`border-b ${surface.borderHairline}`}>
          <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 py-3.5 text-xs font-semibold sm:px-6 lg:px-8">
            {highlights.map((h) => (
              <span key={h} className="inline-flex items-center gap-2">
                <CheckCircle size={15} weight="fill" style={{ color: store.accentColor }} />
                <span>{h}</span>
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {/* Scoped Search + Category Filter Bar */}
      <section className="mx-auto w-full max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8">
        <div
          className={`flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-center ${surface.borderHairline}`}
        >
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
              style={
                selectedCategory === 'all'
                  ? { backgroundColor: store.primaryColor, color: '#FFFFFF' }
                  : undefined
              }
            >
              All ({storeProducts.length})
            </button>
            {storeCategoryPills.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === cat.id ? '' : `${surface.subtleSurface} ${surface.textMuted}`
                }`}
                style={
                  selectedCategory === cat.id
                    ? { backgroundColor: store.primaryColor, color: '#FFFFFF' }
                    : undefined
                }
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <MagnifyingGlass
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${store.name}...`}
              className={`h-10 w-full rounded-full border pl-9 pr-4 text-xs focus:outline-none ${surface.borderHairline} ${
                isDark
                  ? 'bg-white/5 text-white placeholder:text-slate-400'
                  : 'bg-[#F4F4F5] text-slate-950 placeholder:text-slate-500 focus:bg-white'
              }`}
            />
          </div>
        </div>

        {/* Brand Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className={`py-16 text-center text-sm ${surface.textMuted}`}>
            {storeProducts.length === 0
              ? `${store.name} is curating its first drop on Shop Noma — check back soon!`
              : `No items matching "${searchQuery}".`}
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} brandTheme={brandTheme} />
            ))}
          </div>
        )}

        {/* Brand Story / Manifesto Block */}
        {store.manifesto ? (
          <div
            className={`mt-14 rounded-2xl border p-6 text-center sm:p-10 ${surface.borderHairline}`}
            style={{ borderColor: `${store.accentColor}55` }}
          >
            <p
              className="text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: store.accentColor }}
            >
              Our Story · {store.name}
            </p>
            <p
              className="mx-auto mt-3 max-w-2xl text-base leading-relaxed sm:text-xl"
              style={headingStyle}
            >
              &ldquo;{store.manifesto}&rdquo;
            </p>
          </div>
        ) : null}
      </section>
    </div>
  )
}
