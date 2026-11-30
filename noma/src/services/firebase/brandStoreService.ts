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
  BrandCardStyle,
  BrandHeroLayout,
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
    location: d.location ? String(d.location) : undefined,
    instagramHandle: d.instagramHandle ? String(d.instagramHandle) : undefined,
    whatsappNumber: d.whatsappNumber ? String(d.whatsappNumber) : undefined,
    logoUrl: d.logoUrl ? String(d.logoUrl) : undefined,
    bannerUrl: d.bannerUrl ? String(d.bannerUrl) : undefined,
    supplierId: d.supplierId ? String(d.supplierId) : undefined,
    primaryColor: String(d.primaryColor || '#111827'),
    accentColor: String(d.accentColor || '#FEB719'),
    surfaceTone: (d.surfaceTone as BrandSurfaceTone) || 'white',
    typographyStyle: (d.typographyStyle as BrandTypographyStyle) || 'modern-sans',
    uniquenessMotif: (d.uniquenessMotif as BrandUniquenessMotif) || 'gold-hairline-strips',
    ribbonText: d.ribbonText ? String(d.ribbonText) : undefined,
    heroLayout: (d.heroLayout as BrandHeroLayout) || 'split-editorial',
    cardStyle: (d.cardStyle as BrandCardStyle) || 'clean-square',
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
      featuredProductIds: payload.featuredProductIds || [],
      status: payload.status,
      createdAt: payload.createdAt,
      updatedAt: payload.updatedAt,
      serverUpdatedAt: serverTimestamp(),
    }
    if (payload.location) docData.location = payload.location
    if (payload.instagramHandle) docData.instagramHandle = payload.instagramHandle
    if (payload.whatsappNumber) docData.whatsappNumber = payload.whatsappNumber
    if (payload.logoUrl) docData.logoUrl = payload.logoUrl
    if (payload.bannerUrl) docData.bannerUrl = payload.bannerUrl
    if (payload.supplierId) docData.supplierId = payload.supplierId
    if (payload.ribbonText) docData.ribbonText = payload.ribbonText

    await setDoc(doc(db, COLLECTION_NAME, cleanSlug), docData)
    return payload
  },

  deleteBrandStore: async (slug: string): Promise<void> => {
    const clean = normalizeBrandSlug(slug)
    if (!clean) return
    await deleteDoc(doc(db, COLLECTION_NAME, clean))
  },
}
