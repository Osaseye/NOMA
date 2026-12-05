import React, { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Check,
  Copy,
  EnvelopeSimple,
  Image as ImageIcon,
  Layout,
  Palette,
  PencilSimple,
  Plus,
  Sparkle,
  SpinnerGap,
  SquaresFour,
  Storefront,
  TextAa,
  Trash,
  UploadSimple,
  UserCircle,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { BrandMotifTopAccent } from '../../features/brand-stores/BrandMotifAccent'
import {
  BRAND_TYPOGRAPHY_OPTIONS,
  getBrandCardRadiusClass,
  getBrandHeadingStyle,
  getBrandInitials,
  getBrandSurfaceClasses,
  isDarkSurfaceTone,
  loadAllBrandFonts,
} from '../../features/brand-stores/brandThemeUtils'
import {
  brandStoreService,
  normalizeBrandSlug,
} from '../../services/firebase/brandStoreService'
import { emailService } from '../../services/email/emailService'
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
  BrandUniquenessMotif,
} from '../../types/commerce'

type StudioTab =
  | 'identity'
  | 'palette-fonts'
  | 'motifs'
  | 'hero'
  | 'cards'
  | 'story'

const STUDIO_TABS: { id: StudioTab; label: string; short: string }[] = [
  { id: 'identity', label: '1. Identity & Media', short: 'Identity' },
  { id: 'palette-fonts', label: '2. Palette & 16 Fonts', short: 'Fonts' },
  { id: 'motifs', label: '3. Motifs & Strips', short: 'Motifs' },
  { id: 'hero', label: '4. Hero Layouts (16)', short: 'Hero' },
  { id: 'cards', label: '5. Product Cards', short: 'Cards' },
  { id: 'story', label: '6. Story & Catalog', short: 'Story' },
]

const SURFACE_TONES: { id: BrandSurfaceTone; label: string; swatch: string; desc: string }[] = [
  { id: 'white', label: 'Pure White', swatch: '#FFFFFF', desc: 'Crisp gallery' },
  { id: 'warm-ivory', label: 'Warm Ivory', swatch: '#FAF8F4', desc: 'Editorial cream' },
  { id: 'champagne-cream', label: 'Champagne', swatch: '#F6EFE6', desc: 'Luxe boutique' },
  { id: 'soft-blush', label: 'Soft Blush', swatch: '#FCF4F6', desc: 'Beauty & floral' },
  { id: 'sage-linen', label: 'Sage Linen', swatch: '#F2F5F1', desc: 'Calm organic' },
  { id: 'slate-mist', label: 'Slate Mist', swatch: '#F3F5F8', desc: 'Cool modern' },
  { id: 'noir-dark', label: 'Noir Dark', swatch: '#0B0E14', desc: 'Midnight luxury' },
  { id: 'espresso-luxe', label: 'Espresso', swatch: '#171210', desc: 'Warm dark cocoa' },
]

const STRIP_COLOR_PRESETS = [
  { label: 'Champagne Gold', hex: '#C89B3C' },
  { label: 'Obsidian', hex: '#111827' },
  { label: 'Rose Gold', hex: '#C89B8C' },
  { label: 'Platinum', hex: '#94A3B8' },
  { label: 'Deep Bronze', hex: '#8B6B43' },
  { label: 'Emerald', hex: '#0F5132' },
  { label: 'Noma Blue', hex: '#1049EB' },
  { label: 'Warm Ivory', hex: '#E5DEC9' },
]

const UNIQUENESS_MOTIFS: {
  id: BrandUniquenessMotif
  label: string
  category: 'Strips & Rules' | 'Art Boutique Frames' | 'Minimalist Accents'
  desc: string
}[] = [
  { id: 'none', label: 'Pure Minimal', category: 'Minimalist Accents', desc: 'Zero ornament — pure negative space' },
  { id: 'headline-strips', label: 'Headline Strips', category: 'Strips & Rules', desc: 'Sleek hairline strip with centered micro headline' },
  { id: 'gold-hairline-strips', label: 'Metallic Hairline Strips', category: 'Strips & Rules', desc: 'Razor-thin shimmer strip in your chosen color' },
  { id: 'editorial-double-rule', label: 'Editorial Double Rule', category: 'Strips & Rules', desc: 'Parallel gallery rules across the masthead' },
  { id: 'dual-tone-split-bar', label: 'Dual-Tone Micro Strip', category: 'Strips & Rules', desc: '2.5px architectural split bar (primary + strip)' },
  { id: 'horizon-tick-rule', label: 'Horizon Diamond Rule', category: 'Strips & Rules', desc: 'Ultra-thin centered rule with micro diamond tick' },
  { id: 'linen-divider-stitch', label: 'Couture Micro-Stitch', category: 'Strips & Rules', desc: 'Fine dashed tailor stitch along borders' },
  { id: 'atelier-framed-cards', label: 'Art Boutique Frame', category: 'Art Boutique Frames', desc: 'Minimalist fine-line gallery border on every card' },
  { id: 'gallery-passepartout', label: 'Gallery Passe-Partout', category: 'Art Boutique Frames', desc: 'Double inset museum mat framing on hero & cards' },
  { id: 'floating-border-inset', label: 'Floating Inset Frame', category: 'Art Boutique Frames', desc: 'Delicate 1px inner border floating inside the edge' },
  { id: 'corner-crest-brackets', label: 'Minimal Corner Brackets', category: 'Art Boutique Frames', desc: 'Precision L-brackets framing the hero corners' },
  { id: 'botanical-arch-frame', label: 'Minimal Arch Frame', category: 'Art Boutique Frames', desc: 'Soft architectural museum arch over product wells' },
  { id: 'minimal-hairline-grid', label: 'Swiss Hairline Grid', category: 'Minimalist Accents', desc: 'Subtle architectural studio grid lines in backdrop' },
  { id: 'vertical-brand-spine', label: 'Vertical Margin Spine', category: 'Minimalist Accents', desc: 'Quiet vertical brand lettering along the margin' },
  { id: 'editorial-index-numbers', label: 'Gallery Index Numbers', category: 'Minimalist Accents', desc: 'Minimal 01, 02, 03 exhibition numbers on cards' },
  { id: 'monogram-watermark', label: 'Subtle Monogram Mark', category: 'Minimalist Accents', desc: 'Whisper-light repeating brand initials in hero' },
]

const HERO_LAYOUTS: {
  id: BrandHeroLayout
  label: string
  group: 'Split & Swapped' | 'Full-Bleed & Cinema' | 'Minimal & Gallery' | 'Collage & Runway'
  desc: string
  wireframe: 'split-lr' | 'split-rl' | 'full-left' | 'full-center' | 'min-center' | 'min-left' | 'magazine' | 'collage-lr' | 'collage-rl' | 'spotlight' | 'gallery-lr' | 'gallery-rl' | 'overlap' | 'triptych' | 'duotone' | 'compact'
}[] = [
  { id: 'split-editorial', label: 'Split: Text Left / Photo Right', group: 'Split & Swapped', desc: 'Classic 50/50 editorial split', wireframe: 'split-lr' },
  { id: 'split-editorial-reversed', label: 'Split: Photo Left / Text Right', group: 'Split & Swapped', desc: 'Swapped visual-first 50/50 split', wireframe: 'split-rl' },
  { id: 'duotone-split-band', label: 'Duotone Color Split Band', group: 'Split & Swapped', desc: 'Solid brand color block paired with photo', wireframe: 'duotone' },
  { id: 'asymmetric-spotlight', label: 'Asymmetric Product Spotlight', group: 'Split & Swapped', desc: 'Editorial intro paired with live featured card', wireframe: 'spotlight' },
  { id: 'framed-gallery-hero', label: 'Art Gallery: Frame Left / Text Right', group: 'Minimal & Gallery', desc: 'Museum-matted portrait beside brand plaque', wireframe: 'gallery-lr' },
  { id: 'framed-gallery-reversed', label: 'Art Gallery: Text Left / Frame Right', group: 'Minimal & Gallery', desc: 'Swapped brand plaque beside museum frame', wireframe: 'gallery-rl' },
  { id: 'minimal-boutique', label: 'Minimal Centered Boutique', group: 'Minimal & Gallery', desc: 'Pure centered typography & crest', wireframe: 'min-center' },
  { id: 'minimal-left-manifesto', label: 'Minimal Left Manifesto', group: 'Minimal & Gallery', desc: 'Quiet left-aligned editorial masthead', wireframe: 'min-left' },
  { id: 'compact-strip-header', label: 'Compact Boutique Strip', group: 'Minimal & Gallery', desc: 'Slim header so products appear immediately', wireframe: 'compact' },
  { id: 'full-bleed-banner', label: 'Full-Bleed Left Overlay', group: 'Full-Bleed & Cinema', desc: 'Wide banner with bottom-left brand title', wireframe: 'full-left' },
  { id: 'full-bleed-centered', label: 'Full-Bleed Centered Cinema', group: 'Full-Bleed & Cinema', desc: 'Centered cinema masthead over photography', wireframe: 'full-center' },
  { id: 'floating-card-overlap', label: 'Floating Overlapping Card', group: 'Full-Bleed & Cinema', desc: 'Wide banner with floating brand card overlap', wireframe: 'overlap' },
  { id: 'editorial-magazine-cover', label: 'Magazine Cover Masthead', group: 'Collage & Runway', desc: 'Oversized title above full-width campaign photo', wireframe: 'magazine' },
  { id: 'lookbook-collage', label: 'Collage: Text Left / 3 Photos Right', group: 'Collage & Runway', desc: 'Brand story with 3 staggered lookbook frames', wireframe: 'collage-lr' },
  { id: 'lookbook-collage-reversed', label: 'Collage: 3 Photos Left / Text Right', group: 'Collage & Runway', desc: 'Swapped 3 staggered frames beside story', wireframe: 'collage-rl' },
  { id: 'triptych-showcase', label: '3-Column Triptych Runway', group: 'Collage & Runway', desc: 'Header rule over three vertical runway panels', wireframe: 'triptych' },
]

const CARD_STYLES: { id: BrandCardStyle; label: string; desc: string }[] = [
  { id: 'clean-square', label: 'Clean Square (1:1)', desc: 'Balanced classic card' },
  { id: 'editorial-4-5', label: 'Editorial (4:5)', desc: 'Refined fashion ratio' },
  { id: 'tall-fashion', label: 'Tall Runway (3:4)', desc: 'Portrait lookbook feel' },
  { id: 'minimal-borderless', label: 'Minimal Borderless', desc: 'Floating studio look' },
]

const CARD_RADII: { id: BrandCardRadius; label: string }[] = [
  { id: 'sharp', label: 'Sharp Editorial' },
  { id: 'soft', label: 'Soft Boutique' },
  { id: 'pill-luxury', label: 'Pill Luxury' },
]

const LOGO_WELL_POSITIONS: { id: BrandLogoWellPosition; label: string }[] = [
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-right', label: 'Bottom Right' },
]

const CARD_BG_PRESETS = [
  { label: 'Default', hex: '' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Warm Cream', hex: '#FAF6F0' },
  { label: 'Champagne', hex: '#F3E9DC' },
  { label: 'Soft Blush', hex: '#FDF2F4' },
  { label: 'Sage Tint', hex: '#EEF3EE' },
  { label: 'Obsidian', hex: '#141821' },
  { label: 'Espresso', hex: '#231A16' },
]

const WELL_BG_PRESETS = [
  { label: 'Default', hex: '' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Studio Gray', hex: '#F4F4F5' },
  { label: 'Ivory Well', hex: '#F7F3EC' },
  { label: 'Sandstone', hex: '#EFE7DC' },
  { label: 'Blush Mist', hex: '#F9EBEE' },
]

function HeroWireframeIcon({ kind, accent }: { kind: (typeof HERO_LAYOUTS)[number]['wireframe']; accent: string }) {
  const bar = 'rounded-[2px] bg-slate-300'
  const img = 'rounded-[3px] bg-slate-200 border border-slate-300/80'
  switch (kind) {
    case 'split-rl':
      return (
        <div className="grid h-10 w-full grid-cols-2 gap-1.5 rounded-md bg-slate-50 p-1.5">
          <div className={img} />
          <div className="flex flex-col justify-center gap-1">
            <div className={`h-1.5 w-3/4 ${bar}`} style={{ backgroundColor: accent }} />
            <div className={`h-1 w-full ${bar}`} />
            <div className={`h-1 w-2/3 ${bar}`} />
          </div>
        </div>
      )
    case 'full-left':
      return (
        <div className="relative flex h-10 w-full flex-col justify-end rounded-md bg-slate-800 p-1.5">
          <div className="h-1.5 w-1/2 rounded-[2px]" style={{ backgroundColor: accent }} />
          <div className="mt-1 h-1 w-2/3 rounded-[2px] bg-white/50" />
        </div>
      )
    case 'full-center':
      return (
        <div className="flex h-10 w-full flex-col items-center justify-center rounded-md bg-slate-800 p-1.5">
          <div className="h-1.5 w-1/2 rounded-[2px]" style={{ backgroundColor: accent }} />
          <div className="mt-1 h-1 w-1/3 rounded-[2px] bg-white/50" />
        </div>
      )
    case 'min-center':
      return (
        <div className="flex h-10 w-full flex-col items-center justify-center rounded-md bg-slate-50 p-1.5">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
          <div className="mt-1 h-1.5 w-1/2 rounded-[2px] bg-slate-700" />
          <div className="mt-1 h-1 w-1/3 rounded-[2px] bg-slate-300" />
        </div>
      )
    case 'min-left':
      return (
        <div className="flex h-10 w-full flex-col justify-center rounded-md bg-slate-50 p-2">
          <div className="h-[2px] w-4" style={{ backgroundColor: accent }} />
          <div className="mt-1 h-1.5 w-2/3 rounded-[2px] bg-slate-700" />
          <div className="mt-1 h-1 w-1/2 rounded-[2px] bg-slate-300" />
        </div>
      )
    case 'magazine':
      return (
        <div className="flex h-10 w-full flex-col items-center gap-1 rounded-md bg-slate-50 p-1.5">
          <div className="h-1.5 w-2/3 rounded-[2px] bg-slate-800" />
          <div className={`w-full flex-1 ${img}`} />
        </div>
      )
    case 'collage-lr':
      return (
        <div className="grid h-10 w-full grid-cols-12 gap-1 rounded-md bg-slate-50 p-1.5">
          <div className="col-span-5 flex flex-col justify-center gap-1">
            <div className={`h-1.5 w-4/5 ${bar}`} style={{ backgroundColor: accent }} />
            <div className={`h-1 w-full ${bar}`} />
          </div>
          <div className="col-span-7 grid grid-cols-3 gap-0.5">
            <div className={img} />
            <div className={`${img} mt-1`} />
            <div className={img} />
          </div>
        </div>
      )
    case 'collage-rl':
      return (
        <div className="grid h-10 w-full grid-cols-12 gap-1 rounded-md bg-slate-50 p-1.5">
          <div className="col-span-7 grid grid-cols-3 gap-0.5">
            <div className={img} />
            <div className={`${img} mt-1`} />
            <div className={img} />
          </div>
          <div className="col-span-5 flex flex-col justify-center gap-1">
            <div className={`h-1.5 w-4/5 ${bar}`} style={{ backgroundColor: accent }} />
            <div className={`h-1 w-full ${bar}`} />
          </div>
        </div>
      )
    case 'gallery-lr':
      return (
        <div className="grid h-10 w-full grid-cols-12 gap-1.5 rounded-md bg-slate-50 p-1.5">
          <div className="col-span-5 flex items-center justify-center border p-0.5" style={{ borderColor: accent }}>
            <div className={`h-full w-full ${img}`} />
          </div>
          <div className="col-span-7 flex flex-col justify-center gap-1">
            <div className="h-1.5 w-2/3 rounded-[2px] bg-slate-700" />
            <div className={`h-1 w-full ${bar}`} />
          </div>
        </div>
      )
    case 'gallery-rl':
      return (
        <div className="grid h-10 w-full grid-cols-12 gap-1.5 rounded-md bg-slate-50 p-1.5">
          <div className="col-span-7 flex flex-col justify-center gap-1">
            <div className="h-1.5 w-2/3 rounded-[2px] bg-slate-700" />
            <div className={`h-1 w-full ${bar}`} />
          </div>
          <div className="col-span-5 flex items-center justify-center border p-0.5" style={{ borderColor: accent }}>
            <div className={`h-full w-full ${img}`} />
          </div>
        </div>
      )
    case 'overlap':
      return (
        <div className="relative h-10 w-full rounded-md bg-slate-50 p-1">
          <div className="h-5 w-full rounded-[3px] bg-slate-700" />
          <div
            className="absolute bottom-1 left-2 h-4 w-3/5 rounded-[2px] border bg-white shadow-xs"
            style={{ borderTopColor: accent, borderTopWidth: 2 }}
          />
        </div>
      )
    case 'triptych':
      return (
        <div className="flex h-10 w-full flex-col gap-1 rounded-md bg-slate-50 p-1.5">
          <div className="h-1 w-1/3 rounded-[2px] bg-slate-700" />
          <div className="grid flex-1 grid-cols-3 gap-1">
            <div className={img} />
            <div className={img} />
            <div className={img} />
          </div>
        </div>
      )
    case 'duotone':
      return (
        <div className="grid h-10 w-full grid-cols-2 overflow-hidden rounded-md border border-slate-200">
          <div className="flex flex-col justify-center gap-1 p-1.5" style={{ backgroundColor: accent }}>
            <div className="h-1 w-3/4 rounded-[2px] bg-white/90" />
            <div className="h-1 w-1/2 rounded-[2px] bg-white/50" />
          </div>
          <div className="bg-slate-200" />
        </div>
      )
    case 'compact':
      return (
        <div className="flex h-10 w-full items-center justify-between rounded-md bg-slate-50 px-2">
          <div className="flex items-center gap-1.5">
            <div className="h-4 w-4 rounded" style={{ backgroundColor: accent }} />
            <div className="h-1.5 w-10 rounded-[2px] bg-slate-700" />
          </div>
          <div className="h-1 w-6 rounded-[2px] bg-slate-300" />
        </div>
      )
    case 'spotlight':
      return (
        <div className="grid h-10 w-full grid-cols-12 gap-1.5 rounded-md bg-slate-50 p-1.5">
          <div className="col-span-7 flex flex-col justify-center gap-1">
            <div className={`h-1.5 w-3/4 ${bar}`} style={{ backgroundColor: accent }} />
            <div className={`h-1 w-full ${bar}`} />
          </div>
          <div className="col-span-5 flex items-center justify-center">
            <div className="h-7 w-6 rounded border bg-white shadow-xs" style={{ borderColor: accent }} />
          </div>
        </div>
      )
    default:
      return (
        <div className="grid h-10 w-full grid-cols-2 gap-1.5 rounded-md bg-slate-50 p-1.5">
          <div className="flex flex-col justify-center gap-1">
            <div className={`h-1.5 w-3/4 ${bar}`} style={{ backgroundColor: accent }} />
            <div className={`h-1 w-full ${bar}`} />
            <div className={`h-1 w-2/3 ${bar}`} />
          </div>
          <div className={img} />
        </div>
      )
  }
}

function createBlankDraft(prefill?: {
  name?: string
  whatsapp?: string
  ig?: string
  location?: string
  email?: string
}): BrandStore {
  const cleanName = prefill?.name || ''
  return {
    slug: normalizeBrandSlug(cleanName),
    name: cleanName,
    tagline: '',
    bio: '',
    manifesto: '',
    location: prefill?.location || '',
    instagramHandle: prefill?.ig || '',
    tiktokHandle: '',
    websiteUrl: '',
    whatsappNumber: prefill?.whatsapp || '',
    ownerEmail: prefill?.email || '',
    logoUrl: '',
    bannerUrl: '',
    lookbookImages: [],
    supplierId: '',
    primaryColor: '#111827',
    accentColor: '#C89B3C',
    motifColor: '#C89B3C',
    surfaceTone: 'warm-ivory',
    typographyStyle: 'editorial-serif',
    uniquenessMotif: 'headline-strips',
    ribbonText: '',
    heroLayout: 'split-editorial',
    cardStyle: 'editorial-4-5',
    cardBgColor: '',
    imageWellColor: '',
    cardRadius: 'soft',
    showLogoInCardWell: true,
    logoWellPosition: 'bottom-center',
    brandHighlights: [
      '100% Authentic Brand Pieces',
      'Nationwide Express Delivery',
      'Protected by Shop Noma',
    ],
    featuredProductIds: [],
    status: 'live',
    createdAt: new Date().toISOString(),
  }
}

export const BrandStoresPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const { stores } = useBrandStoreStore()
  const { products } = useProductStore()
  const { suppliers } = useSupplierStore()

  const [editing, setEditing] = useState<BrandStore | null>(null)
  const [activeTab, setActiveTab] = useState<StudioTab>('identity')
  const [fontFilter, setFontFilter] = useState<'All' | 'Serif & Luxury' | 'Minimal & Geometric' | 'Editorial & Display'>('All')
  const [motifFilter, setMotifFilter] = useState<'All' | 'Strips & Rules' | 'Art Boutique Frames' | 'Minimalist Accents'>('All')
  const [heroFilter, setHeroFilter] = useState<'All' | 'Split & Swapped' | 'Full-Bleed & Cinema' | 'Minimal & Gallery' | 'Collage & Runway'>('All')
  const [saving, setSaving] = useState(false)
  const [uploadingField, setUploadingField] = useState<'logo' | 'banner' | null>(null)
  const [productFilter, setProductFilter] = useState('')

  useEffect(() => {
    if (editing) {
      loadAllBrandFonts()
    }
  }, [editing])

  const prefillFromQuery = useMemo(() => {
    const prefillName = searchParams.get('createFor')
    if (!prefillName) return null
    return createBlankDraft({
      name: prefillName,
      whatsapp: searchParams.get('whatsapp') || '',
      ig: searchParams.get('ig') || '',
      location: searchParams.get('location') || '',
      email: searchParams.get('email') || '',
    })
  }, [searchParams])

  const activeDraft = editing || prefillFromQuery

  const openEditor = (draft: BrandStore) => {
    setEditing({
      ...draft,
      motifColor: draft.motifColor || draft.accentColor || '#C89B3C',
    })
    setActiveTab('identity')
  }

  const updateDraft = (patch: Partial<BrandStore>) => {
    setEditing((prev) => {
      const base = prev || prefillFromQuery || createBlankDraft()
      return { ...base, ...patch }
    })
  }

  const handleCloseEditor = () => {
    setEditing(null)
    if (searchParams.has('createFor')) {
      setSearchParams({}, { replace: true })
    }
  }

  const handleUploadAsset = async (
    file: File | undefined,
    field: 'logoUrl' | 'bannerUrl',
  ) => {
    if (!file) return
    setUploadingField(field === 'logoUrl' ? 'logo' : 'banner')
    try {
      const url = await storageService.uploadImage(file, 'brand-stores')
      updateDraft({ [field]: url })
      toast.success(field === 'logoUrl' ? 'Brand logo uploaded' : 'Hero banner uploaded')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploadingField(null)
    }
  }

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!activeDraft) return
    if (!activeDraft.name.trim()) {
      toast.error('Please enter the brand name.')
      setActiveTab('identity')
      return
    }
    const cleanSlug = normalizeBrandSlug(activeDraft.slug || activeDraft.name)
    if (!cleanSlug) {
      toast.error('Please enter a valid storefront URL slug.')
      setActiveTab('identity')
      return
    }

    setSaving(true)
    try {
      const saved = await brandStoreService.saveBrandStore({
        ...activeDraft,
        slug: cleanSlug,
      })
      toast.success(`Storefront "${saved.name}" saved at /store/${saved.slug}`)
      handleCloseEditor()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save brand storefront')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (store: BrandStore) => {
    if (!window.confirm(`Delete storefront "${store.name}" (/store/${store.slug})?`)) return
    try {
      await brandStoreService.deleteBrandStore(store.slug)
      toast.success(`Deleted ${store.name}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete storefront')
    }
  }

  const handleCopyLink = (slug: string) => {
    const url = `${window.location.origin}/store/${slug}`
    navigator.clipboard.writeText(url).then(
      () => toast.success(`Copied ${url}`),
      () => toast.error('Could not copy link'),
    )
  }

  const filteredCatalog = useMemo(() => {
    const q = productFilter.trim().toLowerCase()
    if (!q) return products.slice(0, 40)
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      )
      .slice(0, 40)
  }, [products, productFilter])

  const filteredFonts = useMemo(
    () =>
      fontFilter === 'All'
        ? BRAND_TYPOGRAPHY_OPTIONS
        : BRAND_TYPOGRAPHY_OPTIONS.filter((f) => f.category === fontFilter),
    [fontFilter],
  )

  const filteredMotifs = useMemo(
    () =>
      motifFilter === 'All'
        ? UNIQUENESS_MOTIFS
        : UNIQUENESS_MOTIFS.filter((m) => m.category === motifFilter),
    [motifFilter],
  )

  const filteredHeroes = useMemo(
    () =>
      heroFilter === 'All'
        ? HERO_LAYOUTS
        : HERO_LAYOUTS.filter((h) => h.group === heroFilter),
    [heroFilter],
  )

  const previewSurface = activeDraft
    ? getBrandSurfaceClasses(activeDraft.surfaceTone)
    : getBrandSurfaceClasses('white')
  const previewDark = activeDraft ? isDarkSurfaceTone(activeDraft.surfaceTone) : false
  const previewRadius = getBrandCardRadiusClass(activeDraft?.cardRadius)
  const previewStrip = activeDraft?.motifColor || activeDraft?.accentColor || '#C89B3C'

  const tabIndex = STUDIO_TABS.findIndex((t) => t.id === activeTab)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
            Brand Storefronts Studio
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Design bespoke brand websites with 16 fonts, 16 minimalist motifs, custom strip colors,
            16 swappable hero layouts, and dedicated{' '}
            <Link to="/vendor" className="font-semibold text-[#1049EB] underline">
              Vendor Portal
            </Link>{' '}
            access.
          </p>
        </div>

        {!activeDraft ? (
          <button
            type="button"
            onClick={() => openEditor(createBlankDraft())}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <Plus size={15} weight="bold" />
            <span>Create Brand Storefront</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCloseEditor}
              className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:border-slate-950"
            >
              Back to List
            </button>
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1049EB] px-5 text-xs font-semibold text-white hover:bg-[#0B3AC0] disabled:opacity-60"
            >
              {saving ? <SpinnerGap size={14} className="animate-spin" /> : <Check size={14} weight="bold" />}
              <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Creative Studio Workspace */}
      {activeDraft ? (
        <div className="space-y-5">
          {/* Calm Step/Tab Navigation Bar */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5">
            {STUDIO_TABS.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Left Workspace Panel (Clean, Uncrowded, 1 Focused Tab at a Time) */}
            <form
              onSubmit={handleSave}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 xl:col-span-7"
            >
              <div className="space-y-6">
                {/* TAB 1: IDENTITY & MEDIA */}
                {activeTab === 'identity' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                        <Storefront size={18} className="text-[#1049EB]" />
                        <span>Brand Identity & Media</span>
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Set the storefront name, URL, logo, hero photo, and Vendor Portal login email.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Brand Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={activeDraft.name}
                          onChange={(e) => {
                            const val = e.target.value
                            updateDraft({
                              name: val,
                              ...(!activeDraft.slug ||
                              activeDraft.slug === normalizeBrandSlug(activeDraft.name)
                                ? { slug: normalizeBrandSlug(val) }
                                : {}),
                            })
                          }}
                          placeholder="e.g. L'Oréal Lagos, Chik's Sense"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-slate-950 focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Storefront URL Slug *
                        </label>
                        <div className="flex h-11 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-slate-950 focus-within:bg-white">
                          <span className="border-r border-slate-200 px-3 text-xs font-semibold text-slate-400">
                            /store/
                          </span>
                          <input
                            type="text"
                            required
                            value={activeDraft.slug}
                            onChange={(e) => updateDraft({ slug: normalizeBrandSlug(e.target.value) })}
                            placeholder="chiks-sense"
                            className="h-full w-full bg-transparent px-3 text-sm focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Short Tagline
                        </label>
                        <input
                          type="text"
                          value={activeDraft.tagline}
                          onChange={(e) => updateDraft({ tagline: e.target.value })}
                          placeholder="Handcrafted Luxury Fragrances · Lagos"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-slate-950 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Storefront Status
                        </label>
                        <select
                          value={activeDraft.status}
                          onChange={(e) =>
                            updateDraft({ status: e.target.value as 'draft' | 'live' })
                          }
                          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-slate-950 focus:bg-white focus:outline-none"
                        >
                          <option value="live">Live (Publicly Visible)</option>
                          <option value="draft">Draft (Preview Only)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Brand Bio
                      </label>
                      <textarea
                        rows={2}
                        value={activeDraft.bio}
                        onChange={(e) => updateDraft({ bio: e.target.value })}
                        placeholder="A crisp 1-2 sentence introduction to the brand..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-slate-950 focus:bg-white focus:outline-none"
                      />
                    </div>

                    {/* Vendor Portal Owner Email */}
                    <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4">
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <UserCircle size={16} className="text-[#1049EB]" />
                        <span>Vendor Portal Login Email (for /vendor)</span>
                      </label>
                      <p className="mb-2.5 text-[11px] text-slate-600">
                        The brand owner uses this email at <strong>/vendor</strong> to upload products,
                        set prices, and receive new order alerts.
                      </p>
                      <input
                        type="email"
                        value={activeDraft.ownerEmail || ''}
                        onChange={(e) => updateDraft({ ownerEmail: e.target.value })}
                        placeholder="founder@brandname.com"
                        className="h-10 w-full rounded-lg border border-blue-200 bg-white px-3 text-sm focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>

                    {/* Logo & Hero Banner Uploads */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                        <p className="text-xs font-bold text-slate-800">Brand Logo</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Shown in hero header & inside product card wells.
                        </p>
                        <div className="mt-3 flex items-center gap-3">
                          {activeDraft.logoUrl ? (
                            <img
                              src={activeDraft.logoUrl}
                              alt="Logo"
                              className="h-12 w-12 rounded-xl border border-slate-200 bg-white object-contain p-1"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-400">
                              <ImageIcon size={20} />
                            </div>
                          )}
                          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:border-slate-950">
                            {uploadingField === 'logo' ? (
                              <SpinnerGap size={14} className="animate-spin" />
                            ) : (
                              <UploadSimple size={14} />
                            )}
                            <span>{activeDraft.logoUrl ? 'Replace' : 'Upload Logo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleUploadAsset(e.target.files?.[0], 'logoUrl')}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                        <p className="text-xs font-bold text-slate-800">Hero Banner Photo</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Used for Split, Full-Bleed, Magazine, Gallery & Duotone heroes.
                        </p>
                        <div className="mt-3 flex items-center gap-3">
                          {activeDraft.bannerUrl ? (
                            <img
                              src={activeDraft.bannerUrl}
                              alt="Banner"
                              className="h-12 w-20 rounded-xl border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-20 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-400">
                              <ImageIcon size={20} />
                            </div>
                          )}
                          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:border-slate-950">
                            {uploadingField === 'banner' ? (
                              <SpinnerGap size={14} className="animate-spin" />
                            ) : (
                              <UploadSimple size={14} />
                            )}
                            <span>{activeDraft.bannerUrl ? 'Replace' : 'Upload Banner'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleUploadAsset(e.target.files?.[0], 'bannerUrl')}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: PALETTE & 16 FONTS */}
                {activeTab === 'palette-fonts' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                        <Palette size={18} className="text-[#1049EB]" />
                        <span>Color Palette, Surface Tone & 16 Brand Fonts</span>
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Every font below renders live in its real typeface. Choose the exact character
                        that matches this brand&apos;s personality.
                      </p>
                    </div>

                    {/* Primary & Accent Colors */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/80 p-3.5">
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Primary Brand Color
                        </label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            value={activeDraft.primaryColor}
                            onChange={(e) => updateDraft({ primaryColor: e.target.value })}
                            className="h-9 w-11 cursor-pointer rounded-lg border border-slate-200"
                          />
                          <input
                            type="text"
                            value={activeDraft.primaryColor}
                            onChange={(e) => updateDraft({ primaryColor: e.target.value })}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs uppercase"
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 p-3.5">
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Accent / Highlight Color
                        </label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            value={activeDraft.accentColor}
                            onChange={(e) => updateDraft({ accentColor: e.target.value })}
                            className="h-9 w-11 cursor-pointer rounded-lg border border-slate-200"
                          />
                          <input
                            type="text"
                            value={activeDraft.accentColor}
                            onChange={(e) => updateDraft({ accentColor: e.target.value })}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs uppercase"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Surface Tone */}
                    <div>
                      <label className="mb-2 block text-xs font-bold text-slate-700">
                        Page Surface Tone (8 Palettes)
                      </label>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {SURFACE_TONES.map((tone) => {
                          const selected = activeDraft.surfaceTone === tone.id
                          return (
                            <button
                              key={tone.id}
                              type="button"
                              onClick={() => updateDraft({ surfaceTone: tone.id })}
                              className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                                selected
                                  ? 'border-slate-950 bg-slate-50 ring-1 ring-slate-950'
                                  : 'border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              <span
                                className="h-6 w-6 shrink-0 rounded-full border border-slate-300"
                                style={{ backgroundColor: tone.swatch }}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-slate-900">
                                  {tone.label}
                                </p>
                                <p className="truncate text-[10px] text-slate-500">{tone.desc}</p>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* 16 Typography Characters with Filter */}
                    <div>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          <TextAa size={15} className="text-[#1049EB]" />
                          <span>Typography Character (16 Curated Fonts)</span>
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {(['All', 'Serif & Luxury', 'Minimal & Geometric', 'Editorial & Display'] as const).map(
                            (cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setFontFilter(cat)}
                                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                                  fontFilter === cat
                                    ? 'bg-slate-950 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {cat}
                              </button>
                            ),
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {filteredFonts.map((font) => {
                          const selected = activeDraft.typographyStyle === font.id
                          return (
                            <button
                              key={font.id}
                              type="button"
                              onClick={() => updateDraft({ typographyStyle: font.id })}
                              className={`rounded-xl border p-3.5 text-left transition-all ${
                                selected
                                  ? 'border-slate-950 bg-slate-50 ring-1 ring-slate-950'
                                  : 'border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              <p
                                className="truncate text-lg text-slate-950"
                                style={font.css}
                              >
                                {activeDraft.name || 'Maison Noma'}
                              </p>
                              <div className="mt-1.5 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-slate-700">
                                  {font.label}
                                </span>
                                <span className="text-[10px] text-slate-400">{font.fontName}</span>
                              </div>
                              <p className="mt-0.5 text-[10px] text-slate-500">{font.vibe}</p>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: MOTIFS & STRIPS */}
                {activeTab === 'motifs' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                        <Sparkle size={18} className="text-[#1049EB]" />
                        <span>Signature Motifs, Art Boutique Frames & Strip Color</span>
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Pure minimalism, museum frames, and razor-thin headline strips — customize
                        their exact color independently of your main brand color.
                      </p>
                    </div>

                    {/* Dedicated Strip & Motif Color Picker */}
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-900">
                            Strip, Frame & Motif Color
                          </label>
                          <p className="text-[11px] text-slate-500">
                            Controls the exact color of headline strips, gallery borders, hairlines &
                            brackets.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={activeDraft.motifColor || activeDraft.accentColor || '#C89B3C'}
                            onChange={(e) => updateDraft({ motifColor: e.target.value })}
                            className="h-9 w-11 cursor-pointer rounded-lg border border-slate-200 bg-white"
                          />
                          <input
                            type="text"
                            value={activeDraft.motifColor || activeDraft.accentColor || '#C89B3C'}
                            onChange={(e) => updateDraft({ motifColor: e.target.value })}
                            className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs uppercase"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {STRIP_COLOR_PRESETS.map((preset) => (
                          <button
                            key={preset.hex}
                            type="button"
                            onClick={() => updateDraft({ motifColor: preset.hex })}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all ${
                              (activeDraft.motifColor || activeDraft.accentColor) === preset.hex
                                ? 'border-slate-950 bg-white text-slate-950'
                                : 'border-slate-200 bg-white/80 text-slate-600 hover:border-slate-400'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-slate-300"
                              style={{ backgroundColor: preset.hex }}
                            />
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Filter Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {(['All', 'Strips & Rules', 'Art Boutique Frames', 'Minimalist Accents'] as const).map(
                        (cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setMotifFilter(cat)}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                              motifFilter === cat
                                ? 'bg-slate-950 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {cat}
                          </button>
                        ),
                      )}
                    </div>

                    {/* 16 Motif Cards */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {filteredMotifs.map((motif) => {
                        const selected =
                          activeDraft.uniquenessMotif === motif.id ||
                          (motif.id === 'headline-strips' &&
                            activeDraft.uniquenessMotif === 'signature-ribbon-bar')
                        return (
                          <button
                            key={motif.id}
                            type="button"
                            onClick={() => updateDraft({ uniquenessMotif: motif.id })}
                            className={`rounded-xl border p-3.5 text-left transition-all ${
                              selected
                                ? 'border-slate-950 bg-slate-50 ring-1 ring-slate-950'
                                : 'border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-950">{motif.label}</p>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-500">
                                {motif.category}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-500">{motif.desc}</p>
                          </button>
                        )
                      })}
                    </div>

                    {(activeDraft.uniquenessMotif === 'headline-strips' ||
                      activeDraft.uniquenessMotif === 'signature-ribbon-bar') && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Headline Strip Micro-Caption
                        </label>
                        <input
                          type="text"
                          value={activeDraft.ribbonText || ''}
                          onChange={(e) => updateDraft({ ribbonText: e.target.value })}
                          placeholder={`${activeDraft.name || 'Brand'} · Lagos Atelier · Official Storefront`}
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-slate-950 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: 16 SWAPPABLE HERO LAYOUTS */}
                {activeTab === 'hero' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                        <Layout size={18} className="text-[#1049EB]" />
                        <span>Hero Layout Templates (16 Swappable Layouts)</span>
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Swap photo/text sides, switch between art-gallery framing, full-bleed cinema,
                        lookbook collages, or ultra-minimal typography headers.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          'All',
                          'Split & Swapped',
                          'Minimal & Gallery',
                          'Full-Bleed & Cinema',
                          'Collage & Runway',
                        ] as const
                      ).map((group) => (
                        <button
                          key={group}
                          type="button"
                          onClick={() => setHeroFilter(group)}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                            heroFilter === group
                              ? 'bg-slate-950 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {group}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {filteredHeroes.map((layout) => {
                        const selected = activeDraft.heroLayout === layout.id
                        return (
                          <button
                            key={layout.id}
                            type="button"
                            onClick={() => updateDraft({ heroLayout: layout.id })}
                            className={`flex flex-col gap-2.5 rounded-xl border p-3 text-left transition-all ${
                              selected
                                ? 'border-slate-950 bg-slate-50 ring-1 ring-slate-950'
                                : 'border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            <HeroWireframeIcon kind={layout.wireframe} accent={previewStrip} />
                            <div>
                              <p className="text-xs font-bold text-slate-950">{layout.label}</p>
                              <p className="mt-0.5 text-[11px] text-slate-500">{layout.desc}</p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 5: PRODUCT CARDS */}
                {activeTab === 'cards' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                        <SquaresFour size={18} className="text-[#1049EB]" />
                        <span>Product Card Architecture & Inner-Well Logo</span>
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Color the card itself, tint the inner image square, and place the brand&apos;s
                        logo cleanly inside the bottom edge of the product square.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {CARD_STYLES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => updateDraft({ cardStyle: c.id })}
                          className={`rounded-xl border p-3 text-left transition-all ${
                            activeDraft.cardStyle === c.id
                              ? 'border-slate-950 bg-slate-50 ring-1 ring-slate-950'
                              : 'border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <p className="text-xs font-bold text-slate-900">{c.label}</p>
                          <p className="mt-0.5 text-[10px] text-slate-500">{c.desc}</p>
                        </button>
                      ))}
                    </div>

                    {/* Corner Style */}
                    <div>
                      <label className="mb-2 block text-xs font-bold text-slate-700">
                        Card Corner Style
                      </label>
                      <div className="grid grid-cols-3 gap-2.5">
                        {CARD_RADII.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => updateDraft({ cardRadius: r.id })}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                              (activeDraft.cardRadius || 'soft') === r.id
                                ? 'border-slate-950 bg-slate-950 text-white'
                                : 'border-slate-200 text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Card Background & Image Well Colors */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/80 p-4">
                        <label className="mb-2 block text-xs font-bold text-slate-800">
                          Card Container Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={activeDraft.cardBgColor || '#FFFFFF'}
                            onChange={(e) => updateDraft({ cardBgColor: e.target.value })}
                            className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200"
                          />
                          <input
                            type="text"
                            value={activeDraft.cardBgColor || ''}
                            onChange={(e) => updateDraft({ cardBgColor: e.target.value })}
                            placeholder="Surface default"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {CARD_BG_PRESETS.map((p) => (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => updateDraft({ cardBgColor: p.hex })}
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                                (activeDraft.cardBgColor || '') === p.hex
                                  ? 'border-slate-950 bg-slate-950 text-white'
                                  : 'border-slate-200 bg-white text-slate-600'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 p-4">
                        <label className="mb-2 block text-xs font-bold text-slate-800">
                          Inner Product Image Square Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={activeDraft.imageWellColor || '#F4F4F5'}
                            onChange={(e) => updateDraft({ imageWellColor: e.target.value })}
                            className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200"
                          />
                          <input
                            type="text"
                            value={activeDraft.imageWellColor || ''}
                            onChange={(e) => updateDraft({ imageWellColor: e.target.value })}
                            placeholder="#F4F4F5 default"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {WELL_BG_PRESETS.map((p) => (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => updateDraft({ imageWellColor: p.hex })}
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                                (activeDraft.imageWellColor || '') === p.hex
                                  ? 'border-slate-950 bg-slate-950 text-white'
                                  : 'border-slate-200 bg-white text-slate-600'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Inner-Well Brand Logo */}
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            Show Brand Logo Inside Bottom of Product Square
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Places the brand&apos;s mark neatly inside the bottom of the inner image
                            space on every product card.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={activeDraft.showLogoInCardWell ?? true}
                          onChange={(e) => updateDraft({ showLogoInCardWell: e.target.checked })}
                          className="h-4 w-4 accent-slate-950"
                        />
                      </div>

                      {(activeDraft.showLogoInCardWell ?? true) && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {LOGO_WELL_POSITIONS.map((pos) => (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() => updateDraft({ logoWellPosition: pos.id })}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                (activeDraft.logoWellPosition || 'bottom-center') === pos.id
                                  ? 'border-slate-950 bg-slate-950 text-white'
                                  : 'border-slate-200 bg-white text-slate-700'
                              }`}
                            >
                              {pos.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 6: STORY, SOCIALS & CATALOG */}
                {activeTab === 'story' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-base font-bold text-slate-950">
                        Brand Story, Social Links & Product Catalog
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Add the brand&apos;s manifesto, customer promises, social handles, and link
                        existing catalog items.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Brand Manifesto / Quote (Featured Story Block)
                      </label>
                      <textarea
                        rows={2}
                        value={activeDraft.manifesto || ''}
                        onChange={(e) => updateDraft({ manifesto: e.target.value })}
                        placeholder="Crafted in Lagos for women who command every room..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-slate-950 focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        3 Brand Promise Highlights
                      </label>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {[0, 1, 2].map((idx) => (
                          <input
                            key={idx}
                            type="text"
                            value={activeDraft.brandHighlights?.[idx] || ''}
                            onChange={(e) => {
                              const next = [...(activeDraft.brandHighlights || ['', '', ''])]
                              next[idx] = e.target.value
                              updateDraft({ brandHighlights: next })
                            }}
                            placeholder={`Promise #${idx + 1}`}
                            className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs focus:border-slate-950 focus:bg-white focus:outline-none"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <input
                        type="text"
                        value={activeDraft.location || ''}
                        onChange={(e) => updateDraft({ location: e.target.value })}
                        placeholder="City / Location (e.g. Lekki, Lagos)"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs focus:border-slate-950 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={activeDraft.instagramHandle || ''}
                        onChange={(e) => updateDraft({ instagramHandle: e.target.value })}
                        placeholder="Instagram (@brand)"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs focus:border-slate-950 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={activeDraft.tiktokHandle || ''}
                        onChange={(e) => updateDraft({ tiktokHandle: e.target.value })}
                        placeholder="TikTok (@brand)"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs focus:border-slate-950 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={activeDraft.whatsappNumber || ''}
                        onChange={(e) => updateDraft({ whatsappNumber: e.target.value })}
                        placeholder="WhatsApp (080...)"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs focus:border-slate-950 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={activeDraft.websiteUrl || ''}
                        onChange={(e) => updateDraft({ websiteUrl: e.target.value })}
                        placeholder="Website URL (optional)"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs focus:border-slate-950 focus:bg-white focus:outline-none"
                      />
                      <select
                        value={activeDraft.supplierId || ''}
                        onChange={(e) => updateDraft({ supplierId: e.target.value })}
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs focus:border-slate-950 focus:bg-white focus:outline-none"
                      >
                        <option value="">Link Supplier (Optional)</option>
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Featured Products Picker */}
                    <div className="rounded-xl border border-slate-200/80 p-4">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-800">
                          Pin Existing Products ({activeDraft.featuredProductIds?.length || 0} selected)
                        </label>
                        <input
                          type="text"
                          value={productFilter}
                          onChange={(e) => setProductFilter(e.target.value)}
                          placeholder="Search catalog..."
                          className="h-8 w-44 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs focus:border-slate-950 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                        {filteredCatalog.map((prod) => {
                          const checked = (activeDraft.featuredProductIds || []).includes(prod.id)
                          return (
                            <button
                              key={prod.id}
                              type="button"
                              onClick={() => {
                                const cur = activeDraft.featuredProductIds || []
                                updateDraft({
                                  featuredProductIds: checked
                                    ? cur.filter((id) => id !== prod.id)
                                    : [...cur, prod.id],
                                })
                              }}
                              className={`flex items-center gap-2 rounded-lg border p-1.5 text-left transition-colors ${
                                checked
                                  ? 'border-slate-950 bg-slate-50'
                                  : 'border-slate-200/80 hover:border-slate-300'
                              }`}
                            >
                              <img
                                src={prod.image}
                                alt={prod.name}
                                className="h-8 w-8 shrink-0 rounded bg-[#F4F4F5] object-contain p-0.5"
                              />
                              <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-slate-800">
                                {prod.name}
                              </p>
                              {checked ? <Check size={14} weight="bold" className="text-slate-950" /> : null}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Calm Step Footer */}
              <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={tabIndex <= 0}
                  onClick={() => setActiveTab(STUDIO_TABS[tabIndex - 1].id)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:border-slate-950 disabled:opacity-35"
                >
                  <ArrowLeft size={14} />
                  <span>Previous</span>
                </button>

                <span className="text-[11px] font-semibold text-slate-400">
                  Step {tabIndex + 1} of {STUDIO_TABS.length}
                </span>

                {tabIndex < STUDIO_TABS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab(STUDIO_TABS[tabIndex + 1].id)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-950 px-4 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <span>Next: {STUDIO_TABS[tabIndex + 1].short}</span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1049EB] px-5 text-xs font-semibold text-white hover:bg-[#0B3AC0] disabled:opacity-60"
                  >
                    {saving ? <SpinnerGap size={14} className="animate-spin" /> : <Check size={14} weight="bold" />}
                    <span>Save & Publish</span>
                  </button>
                )}
              </div>
            </form>

            {/* Right Sticky Live Preview */}
            <div className="xl:col-span-5">
              <div className="sticky top-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-slate-900">Live Storefront Preview</p>
                    <p className="text-[10px] text-slate-400">
                      /store/{activeDraft.slug || 'brand-slug'}
                    </p>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white"
                    style={{ backgroundColor: activeDraft.primaryColor }}
                  >
                    {activeDraft.status === 'live' ? 'Live' : 'Draft'}
                  </span>
                </div>

                {/* Miniature Storefront Canvas */}
                <div className={`min-h-[440px] ${previewSurface.pageBg}`}>
                  <BrandMotifTopAccent store={activeDraft} />

                  {/* Mini Hero Preview */}
                  <div className={`border-b p-5 ${previewSurface.borderHairline}`}>
                    <div
                      className={`flex items-center gap-3 ${
                        activeDraft.heroLayout === 'minimal-boutique' ||
                        activeDraft.heroLayout === 'full-bleed-centered' ||
                        activeDraft.heroLayout === 'editorial-magazine-cover'
                          ? 'flex-col text-center'
                          : ''
                      }`}
                    >
                      {activeDraft.logoUrl ? (
                        <img
                          src={activeDraft.logoUrl}
                          alt="Logo"
                          className="h-11 w-11 rounded-xl border bg-white object-contain p-1"
                        />
                      ) : (
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                          style={{ backgroundColor: activeDraft.primaryColor }}
                        >
                          {getBrandInitials(activeDraft.name || 'N')}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3
                          className="truncate text-xl font-bold"
                          style={getBrandHeadingStyle(activeDraft.typographyStyle)}
                        >
                          {activeDraft.name || 'Your Brand Name'}
                        </h3>
                        <p className={`mt-0.5 truncate text-[11px] ${previewSurface.textMuted}`}>
                          {activeDraft.tagline || 'Luxury pieces crafted for modern taste'}
                        </p>
                      </div>
                    </div>

                    {activeDraft.bannerUrl ? (
                      <div
                        className="mt-4 overflow-hidden rounded-xl border"
                        style={{ borderColor: `${previewStrip}66` }}
                      >
                        <img
                          src={activeDraft.bannerUrl}
                          alt="Hero"
                          className="h-24 w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>

                  {/* Mini Product Cards Preview (Showing Colored Card + Inner-Well Logo + Strip Frame) */}
                  <div className="grid grid-cols-2 gap-3 p-4">
                    {[0, 1].map((idx) => (
                      <div
                        key={idx}
                        style={{
                          ...(activeDraft.cardBgColor
                            ? { backgroundColor: activeDraft.cardBgColor }
                            : {}),
                          borderColor: `${previewStrip}70`,
                          ...(activeDraft.uniquenessMotif === 'linen-divider-stitch'
                            ? { borderStyle: 'dashed' }
                            : {}),
                        }}
                        className={`relative border p-2.5 ${previewRadius.outer} ${
                          !activeDraft.cardBgColor ? previewSurface.cardBg : ''
                        }`}
                      >
                        {activeDraft.uniquenessMotif === 'floating-border-inset' ? (
                          <span
                            className={`pointer-events-none absolute inset-1 border opacity-40 ${previewRadius.inner}`}
                            style={{ borderColor: previewStrip }}
                          />
                        ) : null}

                        <div
                          style={{
                            backgroundColor: activeDraft.imageWellColor || '#F4F4F5',
                            ...(activeDraft.uniquenessMotif === 'gallery-passepartout'
                              ? { boxShadow: `inset 0 0 0 1px ${previewStrip}66` }
                              : {}),
                          }}
                          className={`relative flex aspect-square items-center justify-center overflow-hidden ${
                            activeDraft.uniquenessMotif === 'botanical-arch-frame'
                              ? 'rounded-t-[999px] rounded-b-lg'
                              : previewRadius.inner
                          }`}
                        >
                          {activeDraft.uniquenessMotif === 'editorial-index-numbers' ? (
                            <span
                              className="absolute left-2 top-1.5 font-mono text-[9px] font-bold opacity-70"
                              style={{ color: previewStrip }}
                            >
                              0{idx + 1}
                            </span>
                          ) : null}
                          <div className="h-10 w-10 rounded-full bg-slate-300/60" />

                          {(activeDraft.showLogoInCardWell ?? true) && (
                            <div
                              className={`absolute bottom-1.5 flex px-2 ${
                                activeDraft.logoWellPosition === 'bottom-left'
                                  ? 'left-1 justify-start'
                                  : activeDraft.logoWellPosition === 'bottom-right'
                                    ? 'right-1 justify-end'
                                    : 'inset-x-0 justify-center'
                              }`}
                            >
                              {activeDraft.logoUrl ? (
                                <img
                                  src={activeDraft.logoUrl}
                                  alt="Well logo"
                                  className="h-4 max-w-[64px] object-contain opacity-90"
                                />
                              ) : (
                                <span
                                  className="rounded-full bg-white/90 px-2 py-0.5 text-[8px] font-bold uppercase tracking-widest"
                                  style={{ color: activeDraft.primaryColor }}
                                >
                                  {activeDraft.name || 'BRAND'}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <p
                          className={`mt-2 truncate text-[11px] font-semibold ${
                            previewDark ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          Signature Piece 0{idx + 1}
                        </p>
                        <p className="text-[11px] font-bold" style={{ color: previewStrip }}>
                          ₦48,000
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Existing Storefronts List */}
      {!activeDraft && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stores.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Storefront size={36} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-900">No brand storefronts yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Create a bespoke brand website for your first partner vendor.
              </p>
            </div>
          ) : (
            stores.map((store) => (
              <div
                key={store.slug}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-shadow hover:shadow-md"
              >
                <div
                  className="h-1.5 w-full"
                  style={{ backgroundColor: store.motifColor || store.accentColor || '#C89B3C' }}
                />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {store.logoUrl ? (
                        <img
                          src={store.logoUrl}
                          alt={store.name}
                          className="h-12 w-12 rounded-xl border border-slate-200 bg-white object-contain p-1"
                        />
                      ) : (
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                          style={{ backgroundColor: store.primaryColor }}
                        >
                          {getBrandInitials(store.name)}
                        </div>
                      )}
                      <div>
                        <h3 className="text-sm font-bold text-slate-950">{store.name}</h3>
                        <p className="text-xs text-slate-500">/store/{store.slug}</p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        store.status === 'live'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {store.status}
                    </span>
                  </div>

                  {store.ownerEmail ? (
                    <p className="mt-3 truncate text-[11px] text-slate-500">
                      Portal: <strong className="text-slate-700">{store.ownerEmail}</strong>
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => openEditor(store)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-800 hover:border-slate-950"
                    >
                      <PencilSimple size={13} />
                      <span>Design</span>
                    </button>
                    <Link
                      to={`/store/${store.slug}`}
                      target="_blank"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-800 hover:border-slate-950"
                    >
                      <ArrowSquareOut size={13} />
                      <span>Open</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopyLink(store.slug)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:border-slate-950"
                      title="Copy storefront link"
                    >
                      <Copy size={13} />
                    </button>
                    {store.ownerEmail ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const tid = toast.loading(`Sending portal invite to ${store.ownerEmail}...`)
                          const ok = await emailService.sendBrandStoreLiveEmail({
                            brandName: store.name,
                            slug: store.slug,
                            ownerEmail: store.ownerEmail!,
                          })
                          if (ok) toast.success(`Portal invite sent to ${store.ownerEmail}`, { id: tid })
                          else toast.error('Could not send invite email right now.', { id: tid })
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 text-xs font-semibold text-[#1049EB] hover:bg-[#1049EB] hover:text-white"
                        title={`Email live storefront & /vendor invite to ${store.ownerEmail}`}
                      >
                        <EnvelopeSimple size={13} weight="bold" />
                        <span>Invite</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleDelete(store)}
                      className="ml-auto inline-flex h-8 items-center rounded-lg px-2 text-xs text-rose-500 hover:bg-rose-50"
                      title="Delete storefront"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
