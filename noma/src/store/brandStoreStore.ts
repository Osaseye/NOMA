import { create } from 'zustand'
import type { BrandStore, Product } from '../types/commerce'
import { brandStoreService, normalizeBrandSlug } from '../services/firebase/brandStoreService'

let unsubStores: (() => void) | null = null

interface BrandStoreState {
  stores: BrandStore[]
  loaded: boolean
  initBrandStoresListener: () => () => void
  saveStore: (store: BrandStore) => Promise<BrandStore>
  deleteStore: (slug: string) => Promise<void>
  getStoreBySlug: (slug?: string) => BrandStore | undefined
  getStoreForProduct: (product?: Product | null) => BrandStore | undefined
}

export const useBrandStoreStore = create<BrandStoreState>((set, get) => ({
  stores: [],
  loaded: false,

  initBrandStoresListener: () => {
    if (unsubStores) return unsubStores
    unsubStores = brandStoreService.subscribeBrandStores((stores) => {
      set({ stores, loaded: true })
    })
    return () => {
      if (unsubStores) {
        unsubStores()
        unsubStores = null
      }
    }
  },

  saveStore: async (store) => {
    const saved = await brandStoreService.saveBrandStore(store)
    set((state) => {
      const exists = state.stores.some((s) => s.slug === saved.slug)
      return {
        stores: exists
          ? state.stores.map((s) => (s.slug === saved.slug ? saved : s))
          : [saved, ...state.stores],
      }
    })
    return saved
  },

  deleteStore: async (slug) => {
    const clean = normalizeBrandSlug(slug)
    await brandStoreService.deleteBrandStore(clean)
    set((state) => ({
      stores: state.stores.filter((s) => s.slug !== clean),
    }))
  },

  getStoreBySlug: (slug) => {
    if (!slug) return undefined
    const clean = normalizeBrandSlug(slug)
    return get().stores.find((s) => s.slug === clean)
  },

  getStoreForProduct: (product) => {
    if (!product) return undefined
    const liveStores = get().stores.filter((s) => s.status === 'live')
    if (liveStores.length === 0) return undefined

    // 1. Explicit brandStoreSlug match
    if (product.brandStoreSlug) {
      const bySlug = liveStores.find((s) => s.slug === product.brandStoreSlug)
      if (bySlug) return bySlug
    }

    // 2. Explicit featured/assigned product list match
    const byProductList = liveStores.find((s) =>
      (s.featuredProductIds || []).includes(product.id),
    )
    if (byProductList) return byProductList

    // 3. Supplier ID match
    if (product.supplierId) {
      const bySupplier = liveStores.find((s) => s.supplierId && s.supplierId === product.supplierId)
      if (bySupplier) return bySupplier
    }

    // 4. Exact brand name match (ignoring generic 'Noma' / 'Noma Select')
    const prodBrand = (product.brand || '').trim().toLowerCase()
    if (prodBrand && prodBrand !== 'noma' && prodBrand !== 'noma select') {
      const byBrand = liveStores.find((s) => s.name.trim().toLowerCase() === prodBrand)
      if (byBrand) return byBrand
    }

    return undefined
  },
}))
