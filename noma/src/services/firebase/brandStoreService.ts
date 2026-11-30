import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '../../lib/firebase'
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

const COLLECTION_NAME = 'brandStores'

function mapBrandStore(slug: string, d: DocumentData): BrandStore {
  return {
    slug,
    name: String(d.name || ''),
    tagline: String(d.tagline || ''),
    bio: String(d.bio || ''),
    manifesto: d.manifesto ? String(d.manifesto) : undefined,
    location: d.location ? String(d.location) : undefined,
    instagramHandle: d.instagramHandle ? String(d.instagramHandle) : undefined,
    tiktokHandle: d.tiktokHandle ? String(d.tiktokHandle) : undefined,
    websiteUrl: d.websiteUrl ? String(d.websiteUrl) : undefined,
    whatsappNumber: d.whatsappNumber ? String(d.whatsappNumber) : undefined,
    ownerEmail: d.ownerEmail ? String(d.ownerEmail) : undefined,
    logoUrl: d.logoUrl ? String(d.logoUrl) : undefined,
    bannerUrl: d.bannerUrl ? String(d.bannerUrl) : undefined,
    lookbookImages: Array.isArray(d.lookbookImages) ? d.lookbookImages : [],
    supplierId: d.supplierId ? String(d.supplierId) : undefined,
    primaryColor: String(d.primaryColor || '#111827'),
    accentColor: String(d.accentColor || '#C89B3C'),
    motifColor: d.motifColor ? String(d.motifColor) : undefined,
    surfaceTone: (d.surfaceTone as BrandSurfaceTone) || 'white',
    typographyStyle: (d.typographyStyle as BrandTypographyStyle) || 'modern-sans',
    uniquenessMotif: (d.uniquenessMotif as BrandUniquenessMotif) || 'gold-hairline-strips',
    ribbonText: d.ribbonText ? String(d.ribbonText) : undefined,
    heroLayout: (d.heroLayout as BrandHeroLayout) || 'split-editorial',
    cardStyle: (d.cardStyle as BrandCardStyle) || 'clean-square',
    cardBgColor: d.cardBgColor ? String(d.cardBgColor) : undefined,
    imageWellColor: d.imageWellColor ? String(d.imageWellColor) : undefined,
    cardRadius: (d.cardRadius as BrandCardRadius) || 'soft',
    showLogoInCardWell: typeof d.showLogoInCardWell === 'boolean' ? d.showLogoInCardWell : true,
    logoWellPosition: (d.logoWellPosition as BrandLogoWellPosition) || 'bottom-center',
    brandHighlights: Array.isArray(d.brandHighlights) ? d.brandHighlights : [],
    featuredProductIds: Array.isArray(d.featuredProductIds) ? d.featuredProductIds : [],
    status: d.status === 'live' ? 'live' : 'draft',
    createdAt: typeof d.createdAt === 'string' ? d.createdAt : new Date().toISOString(),
    updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
  }
}

export function normalizeBrandSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
}

export const brandStoreService = {
  subscribeBrandStores: (callback: (stores: BrandStore[]) => void) => {
    try {
      const q = query(collection(db, COLLECTION_NAME))
      return onSnapshot(
        q,
        (snapshot) => {
          const list = snapshot.docs
            .map((docSnap) => mapBrandStore(docSnap.id, docSnap.data()))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          callback(list)
        },
        (err) => {
          console.warn('Firestore brandStores subscription notice:', err?.message || err)
        },
      )
    } catch {
      return () => {}
    }
  },

  getBySlug: async (slug: string): Promise<BrandStore | null> => {
    const clean = normalizeBrandSlug(slug)
    if (!clean) return null
    try {
      const snap = await getDoc(doc(db, COLLECTION_NAME, clean))
      if (!snap.exists()) return null
      return mapBrandStore(snap.id, snap.data())
    } catch {
      return null
    }
  },

  saveBrandStore: async (store: BrandStore): Promise<BrandStore> => {
    const cleanSlug = normalizeBrandSlug(store.slug || store.name)
    if (!cleanSlug) {
      throw new Error('Storefront slug is required.')
    }
    const now = new Date().toISOString()
    const payload: BrandStore = {
      ...store,
      slug: cleanSlug,
      createdAt: store.createdAt || now,
      updatedAt: now,
    }

    const docData: Record<string, unknown> = {
      slug: payload.slug,
      name: payload.name,
      tagline: payload.tagline,
      bio: payload.bio,
      primaryColor: payload.primaryColor,
      accentColor: payload.accentColor,
      surfaceTone: payload.surfaceTone,
      typographyStyle: payload.typographyStyle,
      uniquenessMotif: payload.uniquenessMotif,
      heroLayout: payload.heroLayout,
      cardStyle: payload.cardStyle,
      cardRadius: payload.cardRadius || 'soft',
      showLogoInCardWell: payload.showLogoInCardWell ?? true,
      logoWellPosition: payload.logoWellPosition || 'bottom-center',
      brandHighlights: (payload.brandHighlights || []).filter(Boolean),
      lookbookImages: (payload.lookbookImages || []).filter(Boolean),
      featuredProductIds: payload.featuredProductIds || [],
      status: payload.status,
      createdAt: payload.createdAt,
      updatedAt: payload.updatedAt,
      serverUpdatedAt: serverTimestamp(),
    }
    if (payload.manifesto) docData.manifesto = payload.manifesto
    if (payload.location) docData.location = payload.location
    if (payload.instagramHandle) docData.instagramHandle = payload.instagramHandle
    if (payload.tiktokHandle) docData.tiktokHandle = payload.tiktokHandle
    if (payload.websiteUrl) docData.websiteUrl = payload.websiteUrl
    if (payload.whatsappNumber) docData.whatsappNumber = payload.whatsappNumber
    if (payload.ownerEmail) docData.ownerEmail = payload.ownerEmail.trim().toLowerCase()
    if (payload.logoUrl) docData.logoUrl = payload.logoUrl
    if (payload.bannerUrl) docData.bannerUrl = payload.bannerUrl
    if (payload.supplierId) docData.supplierId = payload.supplierId
    if (payload.ribbonText) docData.ribbonText = payload.ribbonText
    if (payload.motifColor) docData.motifColor = payload.motifColor
    if (payload.cardBgColor) docData.cardBgColor = payload.cardBgColor
    if (payload.imageWellColor) docData.imageWellColor = payload.imageWellColor

    await setDoc(doc(db, COLLECTION_NAME, cleanSlug), docData)
    return payload
  },

  deleteBrandStore: async (slug: string): Promise<void> => {
    const clean = normalizeBrandSlug(slug)
    if (!clean) return
    await deleteDoc(doc(db, COLLECTION_NAME, clean))
  },
}
