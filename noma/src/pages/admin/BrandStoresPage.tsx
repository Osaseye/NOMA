import React, { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowSquareOut,
  CheckCircle,
  Copy,
  Palette,
  Plus,
  SealCheck,
  Sparkle,
  Storefront,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { AdminTitle } from '../../components/admin/AdminTitle'
import {
  BrandMonogramBackdrop,
  BrandMotifTopAccent,
} from '../../features/brand-stores/BrandMotifAccent'
import {
  getBrandCardRadiusClass,
  getBrandHeadingStyle,
  getBrandInitials,
  getBrandSurfaceClasses,
} from '../../features/brand-stores/brandThemeUtils'
import { normalizeBrandSlug } from '../../services/firebase/brandStoreService'
import { storageService } from '../../services/firebase/storageService'
import { useBrandStoreStore } from '../../store/brandStoreStore'
import { useProductStore } from '../../store/productStore'
import { useSupplierStore } from '../../store/supplierStore'
import type {
  BrandCardRadius,
  BrandCardStyle,
  BrandHeroLayout,
  BrandLogoWellPosition,
  BrandStore,
  BrandSurfaceTone,
  BrandTypographyStyle,
  BrandUniquenessMotif,
} from '../../types/commerce'

const SURFACE_TONES: Array<{ value: BrandSurfaceTone; label: string; swatch: string }> = [
  { value: 'white', label: 'Crisp White', swatch: '#FFFFFF' },
  { value: 'warm-ivory', label: 'Warm Ivory', swatch: '#FAF8F4' },
  { value: 'champagne-cream', label: 'Champagne Cream', swatch: '#F6EFE6' },
  { value: 'soft-blush', label: 'Soft Blush', swatch: '#FCF4F6' },
  { value: 'sage-linen', label: 'Sage Linen', swatch: '#F2F5F1' },
  { value: 'slate-mist', label: 'Slate Mist', swatch: '#F3F5F8' },
  { value: 'noir-dark', label: 'Luxury Noir', swatch: '#0B0E14' },
  { value: 'espresso-luxe', label: 'Deep Espresso', swatch: '#171210' },
]

const TYPOGRAPHY_STYLES: Array<{ value: BrandTypographyStyle; label: string; sample: string }> = [
  { value: 'modern-sans', label: 'Modern Sans', sample: 'Clean & Contemporary' },
  { value: 'editorial-serif', label: 'Editorial Serif', sample: 'Vogue Magazine Feel' },
  { value: 'luxury-tracked', label: 'Luxury Tracked', sample: 'HIGH-FASHION ATELIER' },
  { value: 'bold-display', label: 'Bold Display', sample: 'STREETWEAR IMPACT' },
  { value: 'classic-monogram', label: 'Classic Italic Serif', sample: 'Heritage Boutique' },
  { value: 'soft-humanist', label: 'Warm Boutique', sample: 'Friendly Everyday' },
]

const UNIQUENESS_MOTIFS: Array<{ value: BrandUniquenessMotif; label: string; hint: string }> = [
  {
    value: 'gold-hairline-strips',
    label: 'Gold Hairline Strips',
    hint: 'Metallic top/bottom strips & delicate accent card borders (L’Oreal feel)',
  },
  {
    value: 'editorial-double-rule',
    label: 'Editorial Double-Rule',
    hint: 'Magazine-style double hairline divider across top of storefront',
  },
  {
    value: 'signature-ribbon-bar',
    label: 'Signature Ribbon Bar',
    hint: 'Branded announcement bar in primary & accent colors',
  },
  {
    value: 'monogram-watermark',
    label: 'Monogram Watermark',
    hint: 'Subtle repeating brand initials woven into the hero backdrop',
  },
  {
    value: 'atelier-framed-cards',
    label: 'Atelier Framed Gallery',
    hint: 'Fine accent-trimmed framing for luxury fashion & beauty',
  },
  {
    value: 'corner-crest-brackets',
    label: 'Corner Crest Brackets',
    hint: 'Architectural L-brackets framing the hero & product cards',
  },
  {
    value: 'vertical-brand-spine',
    label: 'Vertical Brand Spine',
    hint: 'Rotated editorial brand watermark along the hero margin',
  },
  {
    value: 'botanical-arch-frame',
    label: 'Arched Boutique Frame',
    hint: 'Soft arched top frame on product image wells (scents & skincare)',
  },
  {
    value: 'dual-tone-split-bar',
    label: 'Dual-Tone Luxury Split',
    hint: 'Primary + Accent two-tone bar across storefront top',
  },
  {
    value: 'none',
    label: 'Pure Minimal',
    hint: 'Understated gallery canvas with zero decorative trim',
  },
]

const HERO_LAYOUTS: Array<{ value: BrandHeroLayout; label: string; hint: string }> = [
  { value: 'split-editorial', label: 'Split Editorial', hint: 'Logo & story left, showcase right' },
  { value: 'full-bleed-banner', label: 'Full-Bleed Banner', hint: 'Widescreen immersive hero' },
  { value: 'editorial-magazine-cover', label: 'Magazine Cover', hint: 'Oversized title + wide visual' },
  { value: 'lookbook-collage', label: 'Lookbook Collage', hint: '3-photo staggered fashion grid' },
  { value: 'asymmetric-spotlight', label: 'Flagship Spotlight', hint: 'Hero story + live featured card' },
  { value: 'minimal-boutique', label: 'Minimal Centered', hint: 'Centered logo & immediate catalog' },
]

function createBlankDraft(params: URLSearchParams): BrandStore {
  const name = params.get('name') || ''
  const slug = params.get('slug') || normalizeBrandSlug(name)
  return {
    slug,
    name,
    tagline: params.get('tagline') || '',
    bio: params.get('bio') || '',
    manifesto: '',
    location: params.get('location') || '',
    instagramHandle: params.get('ig') || '',
    tiktokHandle: '',
    websiteUrl: '',
    whatsappNumber: params.get('wa') || '',
    ownerEmail: params.get('email') || '',
    logoUrl: '',
    bannerUrl: '',
    lookbookImages: [],
    supplierId: '',
    primaryColor: '#111827',
    accentColor: '#C89B3C',
    surfaceTone: 'warm-ivory',
    typographyStyle: 'editorial-serif',
    uniquenessMotif: 'gold-hairline-strips',
    ribbonText: '',
    heroLayout: 'split-editorial',
    cardStyle: 'tall-fashion',
    cardBgColor: '#FFFFFF',
    imageWellColor: '#F4F4F5',
    cardRadius: 'soft',
    showLogoInCardWell: true,
    logoWellPosition: 'bottom-center',
    brandHighlights: ['Authentic Quality Checked', 'Fast Lagos & Nationwide Delivery', 'Secure Shop Noma Checkout'],
    featuredProductIds: [],
    status: 'live',
    createdAt: '',
  }
}

export const BrandStoresPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const { stores, saveStore, deleteStore } = useBrandStoreStore()
  const { suppliers } = useSupplierStore()
  const { products } = useProductStore()

  const hasPrefill = Boolean(searchParams.get('name') || searchParams.get('slug'))
  const [editing, setEditing] = useState<BrandStore | null>(
    hasPrefill ? createBlankDraft(searchParams) : null,
  )
  const [saving, setSaving] = useState(false)
  const [uploadingField, setUploadingField] = useState<'logo' | 'banner' | null>(null)
  const [productSearch, setProductSearch] = useState('')

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    return products
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (p.brand || '').toLowerCase().includes(q))
      .slice(0, 24)
  }, [products, productSearch])

  const handleImageUpload = async (field: 'logo' | 'banner', file: File | undefined) => {
    if (!file || !editing) return
    setUploadingField(field)
    try {
      const url = await storageService.uploadImage(file, 'brand-stores')
      setEditing((prev) =>
        prev ? { ...prev, [field === 'logo' ? 'logoUrl' : 'bannerUrl']: url } : prev,
      )
      toast.success(`${field === 'logo' ? 'Logo' : 'Banner'} uploaded to Cloudflare R2.`)
    } catch {
      toast.error('Upload failed. Please try again.')
    } finally {
      setUploadingField(null)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const cleanSlug = normalizeBrandSlug(editing.slug || editing.name)
    if (!editing.name.trim() || !cleanSlug) {
      toast.error('Enter a Brand Name and Storefront Slug.')
      return
    }
    setSaving(true)
    try {
      const saved = await saveStore({ ...editing, slug: cleanSlug })
      toast.success(`Storefront "${saved.name}" saved! Live at /store/${saved.slug}`)
      setEditing(null)
    } catch (err) {
      console.error('Save brand store error:', err)
      toast.error('Could not save storefront right now.')
    } finally {
      setSaving(false)
    }
  }

  const handleCopyLink = (slug: string) => {
    const url = `${window.location.origin}/store/${slug}`
    void navigator.clipboard.writeText(url)
    toast.success(`Copied ${url}`)
  }

  const handleDelete = async (store: BrandStore) => {
    if (!window.confirm(`Delete storefront "${store.name}" (/store/${store.slug})?`)) return
    try {
      await deleteStore(store.slug)
      toast.success(`Deleted ${store.name}.`)
    } catch {
      toast.error('Could not delete storefront.')
    }
  }

  if (editing) {
    const previewSurface = getBrandSurfaceClasses(editing.surfaceTone)
    const previewHeadingStyle = getBrandHeadingStyle(editing.typographyStyle)
    const previewRadius = getBrandCardRadiusClass(editing.cardRadius)
    const isArched = editing.uniquenessMotif === 'botanical-arch-frame'
    const logoPosClass =
      editing.logoWellPosition === 'bottom-left'
        ? 'left-2 justify-start'
        : editing.logoWellPosition === 'bottom-right'
          ? 'right-2 justify-end'
          : 'inset-x-0 justify-center'

    return (
      <div className="space-y-6 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminTitle
            title={
              editing.createdAt
                ? `Brand Creative Studio: ${editing.name}`
                : 'Brand Storefront Creative Studio'
            }
            detail="Craft a bespoke online home for this vendor — colors, typography, uniqueness motifs, colored product cards with inner-well brand logo, and Vendor Portal access."
          />
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-slate-950"
          >
            Back to Brand Stores
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 7 Cols: Deep Creative Studio Form */}
          <form
            onSubmit={handleSave}
            className="space-y-7 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7"
          >
            {/* 1. Identity & Portal Owner */}
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                1. Brand Identity, Story &amp; Vendor Portal Access
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => {
                      const nextName = e.target.value
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              name: nextName,
                              slug: prev.createdAt ? prev.slug : normalizeBrandSlug(nextName),
                            }
                          : prev,
                      )
                    }}
                    placeholder="e.g. Chik's Sense"
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-[#1049EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Storefront URL *
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 focus-within:border-[#1049EB]">
                    <span className="bg-[#F4F4F5] px-2.5 py-2.5 text-xs text-slate-500">/store/</span>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editing.createdAt)}
                      value={editing.slug}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, slug: normalizeBrandSlug(e.target.value) } : prev,
                        )
                      }
                      placeholder="chiks-sense"
                      className="h-10 w-full px-2.5 text-sm focus:outline-none disabled:bg-slate-50"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Vendor Portal Login Email
                  </label>
                  <input
                    type="email"
                    value={editing.ownerEmail || ''}
                    onChange={(e) =>
                      setEditing((prev) => (prev ? { ...prev, ownerEmail: e.target.value } : prev))
                    }
                    placeholder="vendor@brand.com (grants /vendor access)"
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tagline</label>
                  <input
                    type="text"
                    value={editing.tagline}
                    onChange={(e) =>
                      setEditing((prev) => (prev ? { ...prev, tagline: e.target.value } : prev))
                    }
                    placeholder="Luxury Nigerian fragrances & everyday elegance"
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Short Bio (Shown in Hero)
                </label>
                <textarea
                  rows={2}
                  value={editing.bio}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, bio: e.target.value } : prev))
                  }
                  placeholder="Introduce the brand to shoppers..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:border-[#1049EB] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Brand Manifesto / Quote (Optional Editorial Footer Block)
                </label>
                <input
                  type="text"
                  value={editing.manifesto || ''}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, manifesto: e.target.value } : prev))
                  }
                  placeholder="e.g. Crafted in Lagos for women who command every room they walk into."
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={editing.location || ''}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, location: e.target.value } : prev))
                  }
                  placeholder="City (Lekki, Lagos)"
                  className="h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                />
                <input
                  type="text"
                  value={editing.instagramHandle || ''}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, instagramHandle: e.target.value } : prev,
                    )
                  }
                  placeholder="Instagram (@handle)"
                  className="h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                />
                <input
                  type="text"
                  value={editing.tiktokHandle || ''}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, tiktokHandle: e.target.value } : prev))
                  }
                  placeholder="TikTok (@handle)"
                  className="h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                />
                <input
                  type="text"
                  value={editing.whatsappNumber || ''}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, whatsappNumber: e.target.value } : prev,
                    )
                  }
                  placeholder="WhatsApp Number"
                  className="h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                />
              </div>

              {/* 3 Custom Brand Promises */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Brand Promise Strip (3 Short Highlights)
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[0, 1, 2].map((idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={(editing.brandHighlights || [])[idx] || ''}
                      onChange={(e) => {
                        const next = [...(editing.brandHighlights || ['', '', ''])]
                        next[idx] = e.target.value
                        setEditing((prev) => (prev ? { ...prev, brandHighlights: next } : prev))
                      }}
                      placeholder={`Highlight #${idx + 1}`}
                      className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs focus:border-[#1049EB] focus:outline-none"
                    />
                  ))}
                </div>
              </div>

              {/* Logo & Banner Upload */}
              <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <span className="block text-xs font-semibold text-slate-700">
                    Brand Logo (Also appears inside Product Cards!)
                  </span>
                  <div className="mt-2 flex items-center gap-3">
                    {editing.logoUrl ? (
                      <img
                        src={editing.logoUrl}
                        alt="Logo preview"
                        className="h-12 w-12 rounded-lg border border-slate-200 object-contain p-1"
                      />
                    ) : null}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-950">
                      <UploadSimple size={14} />
                      <span>{uploadingField === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleImageUpload('logo', e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-3.5">
                  <span className="block text-xs font-semibold text-slate-700">Hero Banner</span>
                  <div className="mt-2 flex items-center gap-3">
                    {editing.bannerUrl ? (
                      <img
                        src={editing.bannerUrl}
                        alt="Banner preview"
                        className="h-12 w-20 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : null}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-950">
                      <UploadSimple size={14} />
                      <span>{uploadingField === 'banner' ? 'Uploading...' : 'Upload Banner'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleImageUpload('banner', e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Open Styling: Colors, 8 Surface Tones & 6 Typography Styles */}
            <div className="space-y-5 border-t border-slate-200 pt-6">
              <div className="flex items-center gap-2">
                <Palette size={16} className="text-[#1049EB]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  2. Palette, Surface Atmosphere &amp; Typography
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Primary Brand Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editing.primaryColor}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, primaryColor: e.target.value } : prev,
                        )
                      }
                      className="h-9 w-9 cursor-pointer rounded border border-slate-200"
                    />
                    <input
                      type="text"
                      value={editing.primaryColor}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, primaryColor: e.target.value } : prev,
                        )
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-2.5 font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Signature Accent Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editing.accentColor}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, accentColor: e.target.value } : prev,
                        )
                      }
                      className="h-9 w-9 cursor-pointer rounded border border-slate-200"
                    />
                    <input
                      type="text"
                      value={editing.accentColor}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, accentColor: e.target.value } : prev,
                        )
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-2.5 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 8 Surface Tones Visual Swatch Picker */}
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700">
                  Storefront Surface Atmosphere (8 Tones)
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SURFACE_TONES.map((tone) => (
                    <button
                      key={tone.value}
                      type="button"
                      onClick={() =>
                        setEditing((prev) => (prev ? { ...prev, surfaceTone: tone.value } : prev))
                      }
                      className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold transition-colors ${
                        editing.surfaceTone === tone.value
                          ? 'border-[#1049EB] ring-1 ring-[#1049EB]'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-slate-300"
                        style={{ backgroundColor: tone.swatch }}
                      />
                      <span className="truncate text-[11px]">{tone.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 6 Typography Pairings */}
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700">
                  Typography Character (6 Editorial Styles)
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {TYPOGRAPHY_STYLES.map((typo) => (
                    <button
                      key={typo.value}
                      type="button"
                      onClick={() =>
                        setEditing((prev) =>
                          prev ? { ...prev, typographyStyle: typo.value } : prev,
                        )
                      }
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        editing.typographyStyle === typo.value
                          ? 'border-[#1049EB] ring-1 ring-[#1049EB]'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <p
                        className="truncate text-sm font-bold text-slate-950"
                        style={getBrandHeadingStyle(typo.value)}
                      >
                        {typo.label}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">{typo.sample}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Signature Uniqueness Motifs (10 Options) & Hero Layouts (6 Options) */}
            <div className="space-y-5 border-t border-slate-200 pt-6">
              <div className="flex items-center gap-2">
                <Sparkle size={16} weight="fill" className="text-[#FEB719]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  3. Signature Brand Uniqueness Motifs (10) &amp; Hero Layout (6)
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {UNIQUENESS_MOTIFS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() =>
                      setEditing((prev) =>
                        prev ? { ...prev, uniquenessMotif: m.value } : prev,
                      )
                    }
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      editing.uniquenessMotif === m.value
                        ? 'border-[#1049EB] ring-1 ring-[#1049EB]'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-950">{m.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{m.hint}</p>
                  </button>
                ))}
              </div>

              {editing.uniquenessMotif === 'signature-ribbon-bar' ? (
                <input
                  type="text"
                  value={editing.ribbonText || ''}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, ribbonText: e.target.value } : prev))
                  }
                  placeholder="Custom announcement ribbon text..."
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                />
              ) : null}

              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700">
                  Hero Layout Template (6 Layouts)
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {HERO_LAYOUTS.map((h) => (
                    <button
                      key={h.value}
                      type="button"
                      onClick={() =>
                        setEditing((prev) => (prev ? { ...prev, heroLayout: h.value } : prev))
                      }
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        editing.heroLayout === h.value
                          ? 'border-[#1049EB] ring-1 ring-[#1049EB]'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-950">{h.label}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{h.hint}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Deep Product Card Styling (Colored Cards + Inner-Well Brand Logo!) */}
            <div className="space-y-4 border-t border-slate-200 pt-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                4. Product Card Designer (Custom Card Color &amp; Inner Brand Logo)
              </h2>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Card Surface Color
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={editing.cardBgColor || '#FFFFFF'}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, cardBgColor: e.target.value } : prev,
                        )
                      }
                      className="h-9 w-9 cursor-pointer rounded border border-slate-200"
                    />
                    <input
                      type="text"
                      value={editing.cardBgColor || '#FFFFFF'}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, cardBgColor: e.target.value } : prev,
                        )
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-2 font-mono text-[11px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Inner Image Well Color
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={editing.imageWellColor || '#F4F4F5'}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, imageWellColor: e.target.value } : prev,
                        )
                      }
                      className="h-9 w-9 cursor-pointer rounded border border-slate-200"
                    />
                    <input
                      type="text"
                      value={editing.imageWellColor || '#F4F4F5'}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, imageWellColor: e.target.value } : prev,
                        )
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-2 font-mono text-[11px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Card Ratio
                  </label>
                  <select
                    value={editing.cardStyle}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, cardStyle: e.target.value as BrandCardStyle } : prev,
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold"
                  >
                    <option value="clean-square">Square (1:1)</option>
                    <option value="editorial-4-5">Editorial (4:5)</option>
                    <option value="tall-fashion">Tall Fashion (3:4)</option>
                    <option value="minimal-borderless">Borderless</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Corner Style
                  </label>
                  <select
                    value={editing.cardRadius || 'soft'}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, cardRadius: e.target.value as BrandCardRadius } : prev,
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold"
                  >
                    <option value="sharp">Sharp Editorial</option>
                    <option value="soft">Soft Rounded</option>
                    <option value="pill-luxury">Pill Luxury</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={editing.showLogoInCardWell !== false}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, showLogoInCardWell: e.target.checked } : prev,
                      )
                    }
                    className="h-4 w-4 accent-[#1049EB]"
                  />
                  <span>Show Brand Logo inside bottom of Product Image Square</span>
                </label>

                {editing.showLogoInCardWell !== false ? (
                  <select
                    value={editing.logoWellPosition || 'bottom-center'}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev
                          ? { ...prev, logoWellPosition: e.target.value as BrandLogoWellPosition }
                          : prev,
                      )
                    }
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold"
                  >
                    <option value="bottom-center">Bottom Center</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="bottom-right">Bottom Right</option>
                  </select>
                ) : null}
              </div>
            </div>

            {/* 5. Product Linking & Status */}
            <div className="space-y-3 border-t border-slate-200 pt-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                5. Link Products &amp; Publish Status
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Auto-Link Supplier
                  </label>
                  <select
                    value={editing.supplierId || ''}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, supplierId: e.target.value || undefined } : prev,
                      )
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                  >
                    <option value="">None (pick manually or via Vendor Portal)</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Storefront Status
                  </label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, status: e.target.value as 'draft' | 'live' } : prev,
                      )
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                  >
                    <option value="live">Live (Publicly Visible)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Manually Assign Products ({(editing.featuredProductIds || []).length} selected)
                </label>
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search catalog to attach products..."
                  className="mb-2 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1049EB] focus:outline-none"
                />
                <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
                  {filteredProducts.map((p) => {
                    const checked = (editing.featuredProductIds || []).includes(p.id)
                    return (
                      <label
                        key={p.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditing((prev) => {
                              if (!prev) return prev
                              const curr = prev.featuredProductIds || []
                              return {
                                ...prev,
                                featuredProductIds: checked
                                  ? curr.filter((id) => id !== p.id)
                                  : [...curr, p.id],
                              }
                            })
                          }
                          className="h-3.5 w-3.5 accent-[#1049EB]"
                        />
                        <span className="truncate font-medium text-slate-800">{p.name}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 rounded-full border border-slate-200 px-5 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1049EB] px-6 text-xs font-semibold text-white hover:bg-[#0D3EC7] disabled:opacity-60"
              >
                <CheckCircle size={15} weight="bold" />
                <span>{saving ? 'Saving...' : 'Save & Publish Storefront'}</span>
              </button>
            </div>
          </form>

          {/* Right 5 Cols: Rich Live Storefront & Inner-Well Logo Card Preview */}
          <aside className="lg:sticky lg:top-20 lg:col-span-5 lg:self-start">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Storefront &amp; Card Preview
            </p>
            <div
              className={`overflow-hidden rounded-2xl border border-slate-200 shadow-sm ${previewSurface.pageBg}`}
            >
              <BrandMotifTopAccent store={editing} />
              <div className="relative overflow-hidden p-5">
                <BrandMonogramBackdrop store={editing} />
                <div className="relative z-10 flex items-center gap-3">
                  {editing.logoUrl ? (
                    <img
                      src={editing.logoUrl}
                      alt="Logo"
                      className="h-12 w-12 rounded-xl border border-slate-200 bg-white object-contain p-1"
                    />
                  ) : (
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                      style={{ backgroundColor: editing.primaryColor }}
                    >
                      {getBrandInitials(editing.name || 'BN')}
                    </div>
                  )}
                  <div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider opacity-80">
                      <SealCheck
                        size={12}
                        weight="fill"
                        style={{ color: editing.accentColor }}
                      />
                      <span>Official Brand Store</span>
                    </div>
                    <h3 className="text-lg font-extrabold" style={previewHeadingStyle}>
                      {editing.name || 'Your Brand Name'}
                    </h3>
                  </div>
                </div>
                <p className={`relative z-10 mt-2 text-xs ${previewSurface.textMuted}`}>
                  {editing.tagline || 'Your brand tagline appears right here.'}
                </p>

                {/* Live Mini Product Cards showing Custom Card Color + Inner-Well Brand Logo */}
                <div className="relative z-10 mt-5 grid grid-cols-2 gap-3">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className={`border p-2.5 ${previewRadius.outer} ${previewSurface.borderHairline}`}
                      style={{
                        backgroundColor: editing.cardBgColor || undefined,
                        borderColor:
                          editing.uniquenessMotif === 'gold-hairline-strips' ||
                          editing.uniquenessMotif === 'atelier-framed-cards' ||
                          editing.uniquenessMotif === 'corner-crest-brackets'
                            ? `${editing.accentColor}77`
                            : undefined,
                      }}
                    >
                      <div
                        className={`relative w-full overflow-hidden ${
                          isArched ? 'rounded-t-[999px] rounded-b-lg' : previewRadius.inner
                        } ${
                          editing.cardStyle === 'tall-fashion'
                            ? 'aspect-[3/4]'
                            : editing.cardStyle === 'editorial-4-5'
                              ? 'aspect-[4/5]'
                              : 'aspect-square'
                        }`}
                        style={{ backgroundColor: editing.imageWellColor || '#F4F4F5' }}
                      >
                        {editing.showLogoInCardWell !== false ? (
                          <div
                            className={`absolute bottom-1.5 flex items-center px-1.5 ${logoPosClass}`}
                          >
                            {editing.logoUrl ? (
                              <img
                                src={editing.logoUrl}
                                alt="Brand"
                                className="h-4 max-w-[68px] object-contain opacity-90"
                              />
                            ) : (
                              <span
                                className="text-[8px] font-extrabold uppercase tracking-[0.14em] opacity-75"
                                style={{ color: editing.primaryColor }}
                              >
                                {editing.name || 'BRAND'}
                              </span>
                            )}
                          </div>
                        ) : null}
                      </div>
                      <p className="mt-2 truncate text-[11px] font-semibold text-slate-900">
                        Signature Piece #{n}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="text-xs font-bold tabular-nums text-slate-900">
                          ₦45,000
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: editing.primaryColor }}
                        >
                          + Add
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-16">
      <AdminTitle
        title="Brand Storefronts"
        detail="Create and manage bespoke, uniquely styled online homes (/store/brand) and Vendor Portal access for Shop Noma brands."
        action={
          <button
            type="button"
            onClick={() => setEditing(createBlankDraft(new URLSearchParams()))}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1049EB] px-5 text-xs font-semibold text-white hover:bg-[#0D3EC7]"
          >
            <Plus size={15} weight="bold" />
            <span>New Brand Storefront</span>
          </button>
        }
      />

      {stores.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Storefront size={36} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-900">No brand storefronts yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Click &ldquo;New Brand Storefront&rdquo; above or approve a brand in Vendor Applications
            to launch their custom storefront.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stores.map((store) => (
            <div
              key={store.slug}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <div>
                <BrandMotifTopAccent store={store} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {store.logoUrl ? (
                        <img
                          src={store.logoUrl}
                          alt={store.name}
                          className="h-11 w-11 rounded-xl border border-slate-200 object-contain p-1"
                        />
                      ) : (
                        <div
                          className="flex h-11 w-11 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                          style={{ backgroundColor: store.primaryColor }}
                        >
                          {getBrandInitials(store.name)}
                        </div>
                      )}
                      <div>
                        <h3 className="text-sm font-bold text-slate-950">{store.name}</h3>
                        <p className="font-mono text-[11px] text-slate-500">/store/{store.slug}</p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        store.status === 'live' ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {store.status}
                    </span>
                  </div>

                  {store.tagline ? (
                    <p className="mt-3 line-clamp-2 text-xs text-slate-600">{store.tagline}</p>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-slate-200"
                      style={{ backgroundColor: store.primaryColor }}
                      title="Primary Color"
                    />
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-slate-200"
                      style={{ backgroundColor: store.accentColor }}
                      title="Accent Color"
                    />
                    <span className="capitalize">{store.uniquenessMotif.replace(/-/g, ' ')}</span>
                    {store.ownerEmail ? (
                      <span className="truncate text-slate-400">· {store.ownerEmail}</span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/store/${store.slug}`}
                    target="_blank"
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 px-3 text-[11px] font-semibold text-slate-800 hover:border-slate-950"
                  >
                    <ArrowSquareOut size={13} />
                    <span>View</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCopyLink(store.slug)}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 px-3 text-[11px] font-semibold text-slate-700 hover:border-slate-950"
                  >
                    <Copy size={13} />
                    <span>Copy Link</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing(store)}
                    className="h-8 rounded-full bg-slate-950 px-3.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(store)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-400 hover:border-rose-300 hover:text-rose-600"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
