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
  Storefront,
  TiktokLogo,
  WhatsappLogo,
} from '@phosphor-icons/react'
import { ProductCard } from '../../components/commerce/ProductCard'
import { BrandHeroRenderer } from '../../features/brand-stores/BrandHeroRenderer'
import {
  BrandMonogramBackdrop,
  BrandMotifTopAccent,
} from '../../features/brand-stores/BrandMotifAccent'
import {
  buildBrandThemeTokens,
  getBrandHeadingStyle,
  getBrandSurfaceClasses,
  isDarkSurfaceTone,
  loadBrandFont,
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

  useEffect(() => {
    if (store?.typographyStyle) {
      loadBrandFont(store.typographyStyle)
    }
  }, [store?.typographyStyle])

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
  const stripColor = store.motifColor || store.accentColor || '#C89B3C'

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

      {/* Storefront Hero Section (16 Swappable Layout Templates) */}
      <section className={`relative overflow-hidden border-b ${surface.borderHairline}`}>
        <BrandMonogramBackdrop store={store} />
        <BrandHeroRenderer
          store={store}
          storeProducts={storeProducts}
          brandTheme={brandTheme}
          surface={surface}
          headingStyle={headingStyle}
          renderSocialRow={renderSocialRow}
        />
      </section>

      {/* Brand Highlights / Promises Strip */}
      {highlights.length > 0 ? (
        <section className={`border-b ${surface.borderHairline}`}>
          <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 py-3.5 text-xs font-semibold sm:px-6 lg:px-8">
            {highlights.map((h) => (
              <span key={h} className="inline-flex items-center gap-2">
                <CheckCircle size={15} weight="fill" style={{ color: stripColor }} />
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
            {filteredProducts.map((product, idx) => (
              <ProductCard key={product.id} product={product} index={idx} brandTheme={brandTheme} />
            ))}
          </div>
        )}

        {/* Brand Story / Manifesto Block */}
        {store.manifesto ? (
          <div
            className={`mt-14 rounded-2xl border p-6 text-center sm:p-10 ${surface.borderHairline}`}
            style={{ borderColor: `${stripColor}55` }}
          >
            <p
              className="text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: stripColor }}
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
