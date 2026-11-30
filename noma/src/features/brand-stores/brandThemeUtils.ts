import type React from 'react'
import type {
  BrandCardRadius,
  BrandLogoWellPosition,
  BrandStore,
  BrandSurfaceTone,
  BrandTypographyStyle,
} from '../../types/commerce'

export interface BrandThemeTokens {
  brandName?: string
  logoUrl?: string
  primaryColor: string
  accentColor: string
  motifColor: string
  surfaceTone: BrandSurfaceTone
  typographyStyle: BrandTypographyStyle
  uniquenessMotif: BrandStore['uniquenessMotif']
  cardStyle: BrandStore['cardStyle']
  cardBgColor?: string
  imageWellColor?: string
  cardRadius?: BrandCardRadius
  showLogoInCardWell?: boolean
  logoWellPosition?: BrandLogoWellPosition
  brandSlug?: string
}

export interface BrandTypographyMeta {
  id: BrandTypographyStyle
  label: string
  category: 'Serif & Luxury' | 'Minimal & Geometric' | 'Editorial & Display'
  fontName: string
  vibe: string
  googleFontQuery?: string
  css: React.CSSProperties
}

export const BRAND_TYPOGRAPHY_OPTIONS: BrandTypographyMeta[] = [
  {
    id: 'modern-sans',
    label: 'Modern Sans',
    category: 'Minimal & Geometric',
    fontName: 'Plus Jakarta Sans',
    vibe: 'Crisp contemporary boutique',
    css: { fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', letterSpacing: '-0.02em', fontWeight: 700 },
  },
  {
    id: 'outfit-minimal',
    label: 'Outfit Minimal',
    category: 'Minimal & Geometric',
    fontName: 'Outfit',
    vibe: 'Pure architectural minimalism',
    googleFontQuery: 'Outfit:wght@400;600;700',
    css: { fontFamily: '"Outfit", sans-serif', letterSpacing: '-0.015em', fontWeight: 600 },
  },
  {
    id: 'space-architect',
    label: 'Space Architect',
    category: 'Minimal & Geometric',
    fontName: 'Space Grotesk',
    vibe: 'Gallery & design studio',
    googleFontQuery: 'Space+Grotesk:wght@500;700',
    css: { fontFamily: '"Space Grotesk", sans-serif', letterSpacing: '-0.03em', fontWeight: 700 },
  },
  {
    id: 'mono-archive',
    label: 'Archive Mono',
    category: 'Minimal & Geometric',
    fontName: 'JetBrains Mono',
    vibe: 'Minimalist capsule & archive',
    css: { fontFamily: '"JetBrains Mono", monospace', letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 },
  },
  {
    id: 'editorial-serif',
    label: 'Playfair Editorial',
    category: 'Serif & Luxury',
    fontName: 'Playfair Display',
    vibe: 'High-fashion Vogue editorial',
    googleFontQuery: 'Playfair+Display:ital,wght@0,500;0,700;1,500',
    css: { fontFamily: '"Playfair Display", Georgia, serif', letterSpacing: '-0.015em', fontWeight: 600 },
  },
  {
    id: 'cormorant-couture',
    label: 'Cormorant Couture',
    category: 'Serif & Luxury',
    fontName: 'Cormorant Garamond',
    vibe: 'Parisian couture & fine silk',
    googleFontQuery: 'Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500',
    css: { fontFamily: '"Cormorant Garamond", Georgia, serif', letterSpacing: '0.01em', fontWeight: 600 },
  },
  {
    id: 'bodoni-runway',
    label: 'Bodoni Runway',
    category: 'Serif & Luxury',
    fontName: 'Bodoni Moda',
    vibe: 'Sharp high-contrast luxury',
    googleFontQuery: 'Bodoni+Moda:opsz,wght@6..96,500;6..96,700',
    css: { fontFamily: '"Bodoni Moda", Georgia, serif', letterSpacing: '-0.02em', fontWeight: 600 },
  },
  {
    id: 'cinzel-imperial',
    label: 'Cinzel Imperial',
    category: 'Serif & Luxury',
    fontName: 'Cinzel',
    vibe: 'Engraved fragrance & jewelry',
    googleFontQuery: 'Cinzel:wght@500;600;700',
    css: { fontFamily: '"Cinzel", Georgia, serif', letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600 },
  },
  {
    id: 'prata-luxe',
    label: 'Prata Luxe',
    category: 'Serif & Luxury',
    fontName: 'Prata',
    vibe: 'Refined skincare & beauty',
    googleFontQuery: 'Prata',
    css: { fontFamily: '"Prata", Georgia, serif', letterSpacing: '-0.01em', fontWeight: 400 },
  },
  {
    id: 'dm-serif-atelier',
    label: 'DM Serif Atelier',
    category: 'Serif & Luxury',
    fontName: 'DM Serif Display',
    vibe: 'Warm modern Nigerian luxury',
    googleFontQuery: 'DM+Serif+Display:ital@0;1',
    css: { fontFamily: '"DM Serif Display", Georgia, serif', letterSpacing: '-0.01em', fontWeight: 400 },
  },
  {
    id: 'classic-monogram',
    label: 'Baskerville Italic',
    category: 'Serif & Luxury',
    fontName: 'Libre Baskerville',
    vibe: 'Timeless heritage atelier',
    googleFontQuery: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400',
    css: { fontFamily: '"Libre Baskerville", Georgia, serif', fontStyle: 'italic', letterSpacing: '-0.01em', fontWeight: 400 },
  },
  {
    id: 'soft-humanist',
    label: 'Lora Artisan',
    category: 'Serif & Luxury',
    fontName: 'Lora',
    vibe: 'Warm botanical & handcrafted',
    googleFontQuery: 'Lora:ital,wght@0,500;0,700;1,500',
    css: { fontFamily: '"Lora", Georgia, serif', letterSpacing: '-0.005em', fontWeight: 600 },
  },
  {
    id: 'luxury-tracked',
    label: 'Montserrat Wide',
    category: 'Editorial & Display',
    fontName: 'Montserrat',
    vibe: 'Spaced luxury fashion house',
    googleFontQuery: 'Montserrat:wght@500;600;700',
    css: { fontFamily: '"Montserrat", sans-serif', letterSpacing: '0.2em', textTransform: 'uppercase', fontWeight: 600 },
  },
  {
    id: 'syne-avantgarde',
    label: 'Syne Avant-Garde',
    category: 'Editorial & Display',
    fontName: 'Syne',
    vibe: 'Art house & creative label',
    googleFontQuery: 'Syne:wght@600;700;800',
    css: { fontFamily: '"Syne", sans-serif', letterSpacing: '-0.03em', fontWeight: 700 },
  },
  {
    id: 'oswald-editorial',
    label: 'Oswald Tall',
    category: 'Editorial & Display',
    fontName: 'Oswald',
    vibe: 'Tall condensed lookbook',
    googleFontQuery: 'Oswald:wght@500;600;700',
    css: { fontFamily: '"Oswald", sans-serif', letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 },
  },
  {
    id: 'bold-display',
    label: 'Bebas Runway Drop',
    category: 'Editorial & Display',
    fontName: 'Bebas Neue',
    vibe: 'Bold streetwear & footwear',
    googleFontQuery: 'Bebas+Neue',
    css: { fontFamily: '"Bebas Neue", sans-serif', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 400 },
  },
]

const loadedFontIds = new Set<string>()

export function loadBrandFont(style: BrandTypographyStyle): void {
  if (typeof document === 'undefined') return
  const meta = BRAND_TYPOGRAPHY_OPTIONS.find((item) => item.id === style)
  if (!meta?.googleFontQuery || loadedFontIds.has(meta.id)) return
  loadedFontIds.add(meta.id)
  const linkId = `noma-brand-font-${meta.id}`
  if (document.getElementById(linkId)) return
  const link = document.createElement('link')
  link.id = linkId
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${meta.googleFontQuery}&display=swap`
  document.head.appendChild(link)
}

export function loadAllBrandFonts(): void {
  if (typeof document === 'undefined') return
  const linkId = 'noma-brand-fonts-studio-bundle'
  if (document.getElementById(linkId)) return
  const queries = BRAND_TYPOGRAPHY_OPTIONS.map((o) => o.googleFontQuery).filter(Boolean)
  if (queries.length === 0) return
  const link = document.createElement('link')
  link.id = linkId
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?${queries.map((q) => `family=${q}`).join('&')}&display=swap`
  document.head.appendChild(link)
  BRAND_TYPOGRAPHY_OPTIONS.forEach((o) => {
    if (o.googleFontQuery) loadedFontIds.add(o.id)
  })
}

export function isDarkSurfaceTone(tone: BrandSurfaceTone): boolean {
  return tone === 'noir-dark' || tone === 'espresso-luxe'
}

export function getBrandSurfaceClasses(tone: BrandSurfaceTone): {
  pageBg: string
  cardBg: string
  textPrimary: string
  textMuted: string
  borderHairline: string
  subtleSurface: string
} {
  switch (tone) {
    case 'noir-dark':
      return {
        pageBg: 'bg-[#0B0E14] text-white',
        cardBg: 'bg-[#121620] text-white',
        textPrimary: 'text-white',
        textMuted: 'text-slate-400',
        borderHairline: 'border-white/10',
        subtleSurface: 'bg-white/5',
      }
    case 'espresso-luxe':
      return {
        pageBg: 'bg-[#171210] text-[#FBF7F2]',
        cardBg: 'bg-[#221B18] text-[#FBF7F2]',
        textPrimary: 'text-[#FBF7F2]',
        textMuted: 'text-[#C2B3A6]',
        borderHairline: 'border-[#FBF7F2]/12',
        subtleSurface: 'bg-[#FBF7F2]/6',
      }
    case 'warm-ivory':
      return {
        pageBg: 'bg-[#FAF8F4] text-slate-950',
        cardBg: 'bg-white text-slate-950',
        textPrimary: 'text-slate-950',
        textMuted: 'text-stone-600',
        borderHairline: 'border-stone-200/90',
        subtleSurface: 'bg-[#F2EFE8]',
      }
    case 'champagne-cream':
      return {
        pageBg: 'bg-[#F6EFE6] text-[#1C1613]',
        cardBg: 'bg-[#FCF9F4] text-[#1C1613]',
        textPrimary: 'text-[#1C1613]',
        textMuted: 'text-[#6D5E52]',
        borderHairline: 'border-[#E2D4C3]',
        subtleSurface: 'bg-[#ECE1D3]',
      }
    case 'soft-blush':
      return {
        pageBg: 'bg-[#FCF4F6] text-[#1E1418]',
        cardBg: 'bg-white text-[#1E1418]',
        textPrimary: 'text-[#1E1418]',
        textMuted: 'text-[#735A64]',
        borderHairline: 'border-[#F0D9E0]',
        subtleSurface: 'bg-[#F6E6EB]',
      }
    case 'sage-linen':
      return {
        pageBg: 'bg-[#F2F5F1] text-[#141E17]',
        cardBg: 'bg-white text-[#141E17]',
        textPrimary: 'text-[#141E17]',
        textMuted: 'text-[#546659]',
        borderHairline: 'border-[#D7E2D8]',
        subtleSurface: 'bg-[#E5ECE6]',
      }
    case 'slate-mist':
      return {
        pageBg: 'bg-[#F3F5F8] text-slate-950',
        cardBg: 'bg-white text-slate-950',
        textPrimary: 'text-slate-950',
        textMuted: 'text-slate-600',
        borderHairline: 'border-slate-200',
        subtleSurface: 'bg-slate-200/60',
      }
    default:
      return {
        pageBg: 'bg-white text-slate-950',
        cardBg: 'bg-white text-slate-950',
        textPrimary: 'text-slate-950',
        textMuted: 'text-slate-600',
        borderHairline: 'border-slate-200/80',
        subtleSurface: 'bg-[#F4F4F5]',
      }
  }
}

export function getBrandHeadingStyle(style: BrandTypographyStyle): React.CSSProperties {
  const found = BRAND_TYPOGRAPHY_OPTIONS.find((item) => item.id === style)
  return found ? found.css : {}
}

export function getBrandCardRadiusClass(radius?: BrandCardRadius): {
  outer: string
  inner: string
} {
  if (radius === 'sharp') return { outer: 'rounded-none', inner: 'rounded-none' }
  if (radius === 'pill-luxury') return { outer: 'rounded-3xl', inner: 'rounded-2xl' }
  return { outer: 'rounded-2xl', inner: 'rounded-xl' }
}

export function getBrandInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'N'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

export function buildBrandThemeTokens(store: BrandStore): BrandThemeTokens {
  return {
    brandName: store.name,
    logoUrl: store.logoUrl,
    primaryColor: store.primaryColor || '#111827',
    accentColor: store.accentColor || '#C89B3C',
    motifColor: store.motifColor || store.accentColor || '#C89B3C',
    surfaceTone: store.surfaceTone,
    typographyStyle: store.typographyStyle,
    uniquenessMotif: store.uniquenessMotif,
    cardStyle: store.cardStyle,
    cardBgColor: store.cardBgColor,
    imageWellColor: store.imageWellColor,
    cardRadius: store.cardRadius || 'soft',
    showLogoInCardWell: store.showLogoInCardWell ?? true,
    logoWellPosition: store.logoWellPosition || 'bottom-center',
    brandSlug: store.slug,
  }
}
