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
  switch (style) {
    case 'editorial-serif':
      return { fontFamily: 'Georgia, "Times New Roman", serif', letterSpacing: '-0.015em' }
    case 'bold-display':
      return { letterSpacing: '-0.04em', textTransform: 'uppercase', fontWeight: 900 }
    case 'luxury-tracked':
      return {
        fontFamily: 'Georgia, "Times New Roman", serif',
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        fontWeight: 600,
      }
    case 'soft-humanist':
      return { letterSpacing: '-0.01em', fontWeight: 700 }
    case 'classic-monogram':
      return {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontStyle: 'italic',
        letterSpacing: '-0.01em',
      }
    default:
      return {}
  }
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
