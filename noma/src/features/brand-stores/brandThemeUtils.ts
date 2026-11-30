import type React from 'react'
import type { BrandStore, BrandSurfaceTone, BrandTypographyStyle } from '../../types/commerce'

export interface BrandThemeTokens {
  primaryColor: string
  accentColor: string
  surfaceTone: BrandSurfaceTone
  typographyStyle: BrandTypographyStyle
  uniquenessMotif: BrandStore['uniquenessMotif']
  cardStyle: BrandStore['cardStyle']
  brandSlug?: string
}

export function getBrandSurfaceClasses(tone: BrandSurfaceTone): {
  pageBg: string
  cardBg: string
  textPrimary: string
  textMuted: string
  borderHairline: string
  subtleSurface: string
} {
  if (tone === 'noir-dark') {
    return {
      pageBg: 'bg-[#0B0E14] text-white',
      cardBg: 'bg-[#121620] text-white',
      textPrimary: 'text-white',
      textMuted: 'text-slate-400',
      borderHairline: 'border-white/10',
      subtleSurface: 'bg-white/5',
    }
  }
  if (tone === 'warm-ivory') {
    return {
      pageBg: 'bg-[#FAF8F4] text-slate-950',
      cardBg: 'bg-white text-slate-950',
      textPrimary: 'text-slate-950',
      textMuted: 'text-stone-600',
      borderHairline: 'border-stone-200/90',
      subtleSurface: 'bg-[#F2EFE8]',
    }
  }
  return {
    pageBg: 'bg-white text-slate-950',
    cardBg: 'bg-white text-slate-950',
    textPrimary: 'text-slate-950',
    textMuted: 'text-slate-600',
    borderHairline: 'border-slate-200/80',
    subtleSurface: 'bg-[#F4F4F5]',
  }
}

export function getBrandHeadingStyle(style: BrandTypographyStyle): React.CSSProperties {
  if (style === 'editorial-serif') {
    return { fontFamily: 'Georgia, "Times New Roman", serif', letterSpacing: '-0.01em' }
  }
  if (style === 'bold-display') {
    return { letterSpacing: '-0.035em', textTransform: 'uppercase' }
  }
  return {}
}

export function getBrandInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'N'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}
