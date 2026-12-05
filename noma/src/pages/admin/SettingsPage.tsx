import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowClockwise, Check, Plus, Trash, UploadSimple, Warning } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { AdminTitle } from '../../components/admin/AdminTitle'
import { clearSelectedTestData } from '../../services/firebase/dataCleanupService'
import { storageService } from '../../services/firebase/storageService'
import {
  useAdminStore,
  type DeliveryRider,
  type DeliveryStateConfig,
  type PromoCode,
  type SiteSettings,
} from '../../store/adminStore'
import { DEFAULT_DELIVERY_STATES } from '../../services/firebase/settingsService'
import { useProductStore } from '../../store/productStore'
import { formatNaira } from '../../utils/pricing'

interface LiveKeyStatus {
  id: string
  label: string
  masked: string
  source: 'worker' | 'settings'
  status: 'unused' | 'active' | 'swapped' | 'exhausted'
  requests: number
  lastUsedAt: string | null
  cooldownRemainingSec: number
  lastError: string | null
}

const publicPageOptions = [
  { label: 'All Products Catalog', value: '/catalog' },
  { label: 'Clothing & Footwear', value: '/category/clothing' },
  { label: 'Kitchen & Dining', value: '/category/kitchen' },
  { label: 'Electronics', value: '/category/electronics' },
  { label: 'Home Appliances', value: '/category/appliances' },
  { label: 'Phones & Tablets', value: '/category/phones' },
  { label: 'WhatsApp Bulk Desk', value: '/whatsapp-order' },
]

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    addHeroBanner,
    deleteHeroBanner,
    toggleDealProduct,
    toggleTrendingProduct,
  } = useAdminStore()
  const { products, orders, reviews, updateProduct } = useProductStore()
  const [discountFilter, setDiscountFilter] = useState<'all' | 'discounted'>('all')
  const [discountSearch, setDiscountSearch] = useState('')
  const [updatingDiscountId, setUpdatingDiscountId] = useState<string | null>(null)

  const handleApplyProductDiscount = async (
    productId: string,
    currentFinal: number,
    currentCompareAt: number | undefined,
    percent: number
  ) => {
    const originalRetail =
      currentCompareAt && currentCompareAt > currentFinal ? currentCompareAt : currentFinal
    if (originalRetail <= 0) return
    const nextFinal = Math.max(100, Math.round((originalRetail * (100 - percent)) / 100))
    setUpdatingDiscountId(productId)
    try {
      await updateProduct(productId, {
        compareAtPrice: originalRetail,
        finalPrice: nextFinal,
        discountBadge: `-${percent}%`,
      })
      toast.success(`Applied -${percent}% discount live.`)
    } catch (err: unknown) {
      console.error('Failed to update product discount:', err)
      const message =
        err instanceof Error && err.message
          ? `Failed to update product discount: ${err.message}`
          : 'Failed to update product discount.'
      toast.error(message)
    } finally {
      setUpdatingDiscountId(null)
    }
  }

  const handleClearProductDiscount = async (
    productId: string,
    currentFinal: number,
    currentCompareAt: number | undefined
  ) => {
    const restoredPrice =
      currentCompareAt && currentCompareAt > currentFinal ? currentCompareAt : currentFinal
    setUpdatingDiscountId(productId)
    try {
      await updateProduct(productId, {
        finalPrice: restoredPrice,
        compareAtPrice: 0,
        discountBadge: '',
      })
      toast.success('Discount removed and original price restored.')
    } catch (err: unknown) {
      console.error('Failed to clear product discount:', err)
      const message =
        err instanceof Error && err.message
          ? `Failed to clear product discount: ${err.message}`
          : 'Failed to clear product discount.'
      toast.error(message)
    } finally {
      setUpdatingDiscountId(null)
    }
  }

  const [activeTab, setActiveTab] = useState<
    'storage' | 'delivery' | 'curation' | 'promos' | 'banners' | 'contact' | 'cleanup'
  >('storage')

  const [newPromoCode, setNewPromoCode] = useState('')
  const [newPromoLabel, setNewPromoLabel] = useState('')
  const [newPromoType, setNewPromoType] = useState<'percent' | 'fixed' | 'free-shipping'>('percent')
  const [newPromoValue, setNewPromoValue] = useState<number>(10)
  const [newPromoMin, setNewPromoMin] = useState<number>(20000)

  const [cleanupTargets, setCleanupTargets] = useState({
    orders: true,
    reviews: true,
    feedback: true,
    products: false,
  })
  const [cleanupConfirmText, setCleanupConfirmText] = useState('')
  const [clearingData, setClearingData] = useState(false)

  const handleRunCleanup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (clearingData) return
    if (cleanupConfirmText.trim().toUpperCase() !== 'CLEAR') {
      toast.error('Type CLEAR to confirm before deleting test data.')
      return
    }
    if (
      !cleanupTargets.orders &&
      !cleanupTargets.reviews &&
      !cleanupTargets.feedback &&
      !cleanupTargets.products
    ) {
      toast.error('Select at least one data category to clear.')
      return
    }

    setClearingData(true)
    try {
      const res = await clearSelectedTestData(cleanupTargets)
      const parts: string[] = []
      if (cleanupTargets.orders) parts.push(`${res.ordersDeleted} orders`)
      if (cleanupTargets.reviews) parts.push(`${res.reviewsDeleted} reviews`)
      if (cleanupTargets.feedback) parts.push(`${res.feedbackDeleted} feedback messages`)
      if (cleanupTargets.products) parts.push(`${res.productsDeleted} products`)
      toast.success(`Launch cleanup complete: removed ${parts.join(', ')}.`)
      setCleanupConfirmText('')
    } catch (err) {
      console.error('Launch cleanup failed:', err)
      toast.error('Failed to clear some records. Check your admin permissions and try again.')
    } finally {
      setClearingData(false)
    }
  }

  const [draft, setDraft] = useState<Partial<SiteSettings>>({})

  const allProductsBannerPreview =
    draft.allProductsBannerImage ?? settings.allProductsBannerImage ?? ''
  const announcementText = draft.announcementText ?? settings.announcementText
  const announcementActive = draft.announcementActive ?? settings.announcementActive
  const whatsappNumber = draft.whatsappNumber ?? settings.whatsappNumber
  const supportPhone = draft.supportPhone ?? settings.supportPhone
  const supportEmail = draft.supportEmail ?? settings.supportEmail ?? 'support@shopnoma.com.ng'
  const cloudflareUploadEndpoint =
    draft.cloudflareUploadEndpoint ??
    settings.cloudflareUploadEndpoint ??
    '/api/media/upload'
  const cloudflarePublicUrl = draft.cloudflarePublicUrl ?? settings.cloudflarePublicUrl ?? ''
  const geminiApiKeys = useMemo(
    () => draft.geminiApiKeys ?? settings.geminiApiKeys ?? [],
    [draft.geminiApiKeys, settings.geminiApiKeys]
  )

  // Delivery States, State Rider Prices & Internal Riders (Firestore siteSettings)
  const deliveryStates: DeliveryStateConfig[] = useMemo(
    () =>
      draft.deliveryStates ??
      (Array.isArray(settings.deliveryStates) && settings.deliveryStates.length > 0
        ? settings.deliveryStates
        : DEFAULT_DELIVERY_STATES),
    [draft.deliveryStates, settings.deliveryStates]
  )
  const deliveryRiders: DeliveryRider[] = useMemo(
    () => draft.deliveryRiders ?? settings.deliveryRiders ?? [],
    [draft.deliveryRiders, settings.deliveryRiders]
  )
  const freeDeliveryThreshold =
    draft.freeDeliveryThreshold ?? settings.freeDeliveryThreshold ?? 250000
  const bulkyItemSurcharge =
    draft.bulkyItemSurcharge ?? settings.bulkyItemSurcharge ?? 4000
  const payOnDeliveryEnabled =
    draft.payOnDeliveryEnabled ?? settings.payOnDeliveryEnabled ?? false

  const [stateFilterQuery, setStateFilterQuery] = useState('')
  const [riderName, setRiderName] = useState('')
  const [riderPhone, setRiderPhone] = useState('')
  const [riderState, setRiderState] = useState('Lagos')
  const [riderVehicle, setRiderVehicle] = useState('Dispatch Bike')

  const enabledStatesCount = deliveryStates.filter((s) => s.enabled).length

  const updateSingleState = (
    stateName: string,
    patch: Partial<DeliveryStateConfig>
  ) => {
    const next = deliveryStates.map((s) =>
      s.name === stateName ? { ...s, ...patch } : s
    )
    setDraft((prev) => ({ ...prev, deliveryStates: next }))
  }

  const handleSaveDeliverySettings = (e: React.FormEvent) => {
    e.preventDefault()
    updateSettings({
      deliveryStates,
      deliveryRiders,
      freeDeliveryThreshold: Math.max(0, Number(freeDeliveryThreshold) || 0),
      bulkyItemSurcharge: Math.max(0, Number(bulkyItemSurcharge) || 0),
      payOnDeliveryEnabled,
    })
    setDraft((prev) => ({
      ...prev,
      deliveryStates: undefined,
      deliveryRiders: undefined,
      freeDeliveryThreshold: undefined,
      bulkyItemSurcharge: undefined,
      payOnDeliveryEnabled: undefined,
    }))
    toast.success('Delivery states, rider prices, and dispatch riders synced to Firestore.')
  }

  const handleAddRider = () => {
    if (!riderName.trim() || !riderPhone.trim()) {
      toast.error('Enter rider name and phone number.')
      return
    }
    const newRider: DeliveryRider = {
      id: `rider-${Date.now()}`,
      name: riderName.trim(),
      phone: riderPhone.trim(),
      state: riderState,
      vehicle: riderVehicle.trim() || 'Dispatch Bike',
      active: true,
    }
    const nextRiders = [newRider, ...deliveryRiders]
    setDraft((prev) => ({ ...prev, deliveryRiders: nextRiders }))
    updateSettings({ deliveryRiders: nextRiders })
    setRiderName('')
    setRiderPhone('')
    toast.success(`Rider "${newRider.name}" added (internal dispatch only).`)
  }

  const handleToggleRider = (id: string) => {
    const nextRiders = deliveryRiders.map((r) =>
      r.id === id ? { ...r, active: !r.active } : r
    )
    setDraft((prev) => ({ ...prev, deliveryRiders: nextRiders }))
    updateSettings({ deliveryRiders: nextRiders })
  }

  const handleDeleteRider = (id: string) => {
    const nextRiders = deliveryRiders.filter((r) => r.id !== id)
    setDraft((prev) => ({ ...prev, deliveryRiders: nextRiders }))
    updateSettings({ deliveryRiders: nextRiders })
    toast.success('Rider removed.')
  }

  // Live Gemini Key Pool State (Key 1..4 on Worker + Key 5..N added here)
  const [liveKeys, setLiveKeys] = useState<LiveKeyStatus[]>([])
  const [loadingKeys, setLoadingKeys] = useState(false)
  const [newApiKeyInput, setNewApiKeyInput] = useState('')

  const fetchLiveKeyStatuses = useCallback(async (extraKeysList: string[]) => {
    setLoadingKeys(true)
    try {
      const headers: Record<string, string> = {}
      if (extraKeysList.length > 0) {
        headers['X-Gemini-Api-Keys'] = extraKeysList.join(',')
      }
      const res = await fetch('https://noma-r2-api.inventra.workers.dev/api/ai/keys-status', {
        headers,
      })
      if (res.ok) {
        const data = (await res.json()) as { keys?: LiveKeyStatus[] }
        if (Array.isArray(data.keys)) {
          setLiveKeys(data.keys)
        }
      }
    } catch {
      // Silently ignore network hiccups
    } finally {
      setLoadingKeys(false)
    }
  }, [])

  useEffect(() => {
    if (activeTab !== 'storage') return
    let cancelled = false
    const headers: Record<string, string> = {}
    if (geminiApiKeys.length > 0) {
      headers['X-Gemini-Api-Keys'] = geminiApiKeys.join(',')
    }
    fetch('https://noma-r2-api.inventra.workers.dev/api/ai/keys-status', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { keys?: LiveKeyStatus[] } | null) => {
        if (!cancelled && data && Array.isArray(data.keys)) {
          setLiveKeys(data.keys)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [activeTab, geminiApiKeys])

  const handleAddExtraKey = () => {
    const trimmed = newApiKeyInput.trim()
    if (!trimmed) return
    if (geminiApiKeys.includes(trimmed)) {
      toast.info('This API key is already in your pool.')
      return
    }
    const nextKeys = [...geminiApiKeys, trimmed]
    setDraft((prev) => ({ ...prev, geminiApiKeys: nextKeys }))
    updateSettings({ geminiApiKeys: nextKeys })
    setNewApiKeyInput('')
    toast.success(`Added Key ${liveKeys.length + 1} to the smart-shuffle pool.`)
    fetchLiveKeyStatuses(nextKeys)
  }

  const handleRemoveExtraKey = (extraIndex: number) => {
    const nextKeys = geminiApiKeys.filter((_, idx) => idx !== extraIndex)
    setDraft((prev) => ({ ...prev, geminiApiKeys: nextKeys }))
    updateSettings({ geminiApiKeys: nextKeys })
    toast.success('API key removed from pool.')
    fetchLiveKeyStatuses(nextKeys)
  }

  // Banner form state
  const [newBannerTitle, setNewBannerTitle] = useState('')
  const [newBannerSubtitle, setNewBannerSubtitle] = useState('')
  const [newBannerBadge, setNewBannerBadge] = useState('Featured Collection')
  const [newBannerImageUrl, setNewBannerImageUrl] = useState('')
  const [newBannerTargetUrl, setNewBannerTargetUrl] = useState('/catalog')
  const [showAddBanner, setShowAddBanner] = useState(false)

  const handleAllProductsBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const toastId = toast.loading('Uploading catalog banner...')
    try {
      const downloadUrl = await storageService.uploadImage(file, 'banners')
      setDraft((prev) => ({ ...prev, allProductsBannerImage: downloadUrl }))
      updateSettings({ allProductsBannerImage: downloadUrl })
      toast.success('Catalog header banner updated.', { id: toastId })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to upload banner'
      toast.error(message, { id: toastId })
    }
  }

  const handleBannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const toastId = toast.loading('Uploading banner image...')
    try {
      const downloadUrl = await storageService.uploadImage(file, 'hero-banners')
      setNewBannerImageUrl(downloadUrl)
      toast.success('Banner image uploaded.', { id: toastId })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to upload banner'
      toast.error(message, { id: toastId })
    }
  }

  const handleCreateBanner = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBannerTitle || !newBannerImageUrl) return
    addHeroBanner({
      title: newBannerTitle,
      subtitle: newBannerSubtitle,
      badge: newBannerBadge,
      imageUrl: newBannerImageUrl,
      targetUrl: newBannerTargetUrl,
      active: true,
    })
    setNewBannerTitle('')
    setNewBannerSubtitle('')
    setNewBannerImageUrl('')
    setShowAddBanner(false)
    toast.success('Collection banner added.')
  }

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault()
    updateSettings({
      announcementText,
      announcementActive,
      whatsappNumber,
      supportPhone,
      supportEmail,
    })
    setDraft((prev) => ({
      ...prev,
      announcementText: undefined,
      announcementActive: undefined,
      whatsappNumber: undefined,
      supportPhone: undefined,
      supportEmail: undefined,
    }))
    toast.success('Contact and announcement settings saved.')
  }

  const handleSaveStorageAndAi = (e: React.FormEvent) => {
    e.preventDefault()
    updateSettings({
      storageProvider: 'cloudflare_r2',
      cloudflareUploadEndpoint: cloudflareUploadEndpoint.trim() || 'https://noma-r2-api.inventra.workers.dev/api/media/upload',
      cloudflarePublicUrl: cloudflarePublicUrl.trim(),
      geminiApiKeys,
    })
    setDraft((prev) => ({
      ...prev,
      cloudflareUploadEndpoint: undefined,
      cloudflarePublicUrl: undefined,
      geminiApiKeys: undefined,
    }))
    toast.success('Cloudflare R2 & Gemini AI pool settings saved.')
  }

  return (
    <div className="flex flex-col gap-6 pb-16">
      <AdminTitle
        title="Settings"
        detail="Configure Cloudflare R2 media storage, Gemini AI product pipeline, storefront curation, and contact channels."
      />

      {/* Minimal Monochrome Tabs */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-3">
        {(
          [
            { key: 'storage', label: 'Cloudflare R2 & Gemini AI' },
            { key: 'delivery', label: `Delivery & Riders (${enabledStatesCount} States)` },
            { key: 'curation', label: 'Discounts & Curation' },
            { key: 'promos', label: `Promo Codes & Pixels (${(settings.promoCodes || []).length})` },
            { key: 'banners', label: `Banners (${settings.heroBanners.length})` },
            { key: 'contact', label: 'Store Contact & Top Bar' },
            { key: 'cleanup', label: 'Launch Cleanup' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-500 hover:bg-[#F4F4F5] hover:text-slate-950'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* TAB 1: CLOUDFLARE R2 & GEMINI AI PIPELINE */}
      {activeTab === 'storage' ? (
        <form onSubmit={handleSaveStorageAndAi} className="max-w-3xl space-y-8">
          {/* Cloudflare R2 Configuration (Only Storage Engine) */}
          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-950">
                Cloudflare R2 Media Storage (`noma-media`)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                All product photos, studio mockups, category covers, and banners are stored strictly in Cloudflare R2 with zero egress fees, while Cloud Firestore stores catalog and order data.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cf-upload-endpoint"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Worker Upload Endpoint
                </label>
                <input
                  id="cf-upload-endpoint"
                  type="text"
                  value={cloudflareUploadEndpoint}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      cloudflareUploadEndpoint: e.target.value,
                    }))
                  }
                  placeholder="/api/media/upload"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="cf-public-url"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Public R2 Domain / CDN URL (Optional)
                </label>
                <input
                  id="cf-public-url"
                  type="text"
                  value={cloudflarePublicUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      cloudflarePublicUrl: e.target.value,
                    }))
                  }
                  placeholder="https://media.shopnoma.com (or blank for /media/*)"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Gemini AI Key Pool Manager (Key 1, Key 2, Key 3, Key 4, Key 5...) */}
          <section className="space-y-4 border-t border-slate-200 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-950">
                  Gemini API Key Pool ({liveKeys.length || 4 + geminiApiKeys.length} Keys)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Smart shuffle rotates keys automatically across requests and swaps away from any exhausted key.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fetchLiveKeyStatuses(geminiApiKeys)}
                disabled={loadingKeys}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-slate-950 hover:text-slate-950 disabled:opacity-50"
              >
                <ArrowClockwise size={13} className={loadingKeys ? 'animate-spin' : ''} />
                <span>Refresh Status</span>
              </button>
            </div>

            {/* Keys Table: Key 1, Key 2, Key 3, Key 4, Key 5... */}
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {liveKeys.map((k) => {
                const statusLabel =
                  k.status === 'exhausted'
                    ? `Exhausted (${k.cooldownRemainingSec}s cooldown)`
                    : k.status === 'swapped'
                    ? 'Swapped / Active Now'
                    : k.status === 'active'
                    ? 'Used & Ready'
                    : 'Not Used Yet'
                const extraIdx =
                  k.source === 'settings'
                    ? Number(k.label.replace(/\D/g, '')) -
                      liveKeys.filter((item) => item.source === 'worker').length -
                      1
                    : -1

                return (
                  <div
                    key={k.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="min-w-[52px] font-bold text-slate-950">{k.label}</span>
                      <span className="font-mono text-[11px] text-slate-400">{k.masked}</span>
                      <span className="text-[11px] text-slate-400">
                        {k.source === 'worker' ? 'Cloudflare Secret' : 'Added Here'}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-[11px] font-medium tabular-nums text-slate-500">
                        {k.requests} {k.requests === 1 ? 'use' : 'uses'}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          k.status === 'exhausted' || k.lastError
                            ? 'text-rose-600'
                            : k.status === 'swapped'
                            ? 'text-slate-950 underline underline-offset-4'
                            : k.status === 'active'
                            ? 'text-slate-800'
                            : 'text-slate-400'
                        }`}
                      >
                        {k.lastError && k.status !== 'swapped' && k.status !== 'active'
                          ? k.lastError
                          : statusLabel}
                      </span>
                      {k.source === 'settings' && extraIdx >= 0 ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveExtraKey(extraIdx)}
                          aria-label={`Remove ${k.label}`}
                          className="text-slate-400 hover:text-slate-950"
                        >
                          <Trash size={14} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Add More Keys (Key 5, Key 6, ...) */}
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <input
                type="password"
                value={newApiKeyInput}
                onChange={(e) => setNewApiKeyInput(e.target.value)}
                placeholder={`Paste Key ${(liveKeys.length || 4) + 1} (AIza... or AQ....)`}
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddExtraKey}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-950 bg-white px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-slate-950 hover:text-white"
              >
                <Plus size={14} weight="bold" />
                <span>Add Key {(liveKeys.length || 4) + 1}</span>
              </button>
            </div>
          </section>

          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Save Storage &amp; AI Settings
          </button>
        </form>
      ) : null}

      {/* TAB 2: DELIVERY STATES, RIDER PRICES & INTERNAL RIDERS */}
      {activeTab === 'delivery' ? (
        <form onSubmit={handleSaveDeliverySettings} className="space-y-10">
          {/* Global Delivery Thresholds & Coverage Summary */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-950">
                  Delivery Coverage &amp; Pricing Rules
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Synced live to Firestore. Changes immediately update the storefront state dropdown, cart, and checkout delivery fees.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      deliveryStates: deliveryStates.map((s) => ({ ...s, enabled: true })),
                    }))
                  }
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-slate-950"
                >
                  Enable All ({deliveryStates.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      deliveryStates: deliveryStates.map((s) => ({
                        ...s,
                        enabled: s.name === 'Lagos' || s.name === 'FCT - Abuja',
                      })),
                    }))
                  }
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-slate-950"
                >
                  Lagos &amp; Abuja Only
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Active Delivery States
                </label>
                <div className="flex h-10 items-center rounded-lg border border-slate-200 bg-[#F4F4F5]/60 px-3 text-xs font-bold tabular-nums text-slate-950">
                  {enabledStatesCount} of {deliveryStates.length} states enabled
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Free Standard Delivery Threshold (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={freeDeliveryThreshold}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      freeDeliveryThreshold: Number(e.target.value),
                    }))
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold tabular-nums text-slate-950 focus:border-slate-950 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Bulky Freight Surcharge (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={bulkyItemSurcharge}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      bulkyItemSurcharge: Number(e.target.value),
                    }))
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold tabular-nums text-slate-950 focus:border-slate-950 focus:outline-none"
                />
              </div>
            </div>

            {/* Pay on Delivery Public Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F4F4F5]/50 p-4">
              <div>
                <h3 className="text-xs font-bold text-slate-950">
                  Pay on Delivery (POD) on Storefront Checkout
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  When OFF, shoppers must pay upfront via Kora Instant Bank Transfer before an order is created.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-900">
                <input
                  type="checkbox"
                  checked={payOnDeliveryEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked
                    setDraft((prev) => ({ ...prev, payOnDeliveryEnabled: checked }))
                    updateSettings({ payOnDeliveryEnabled: checked })
                    toast.success(
                      checked
                        ? 'Pay on Delivery enabled on Checkout.'
                        : 'Pay on Delivery hidden — Kora Bank Transfer only.'
                    )
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-950"
                />
                <span>{payOnDeliveryEnabled ? 'Visible to Public' : 'Hidden (Kora Only)'}</span>
              </label>
            </div>
          </section>

          {/* State-by-State Rider Prices Table */}
          <section className="space-y-3 border-t border-slate-200 pt-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-bold text-slate-950">
                  State-by-State Delivery Rider Prices
                </h2>
                <p className="text-xs text-slate-500">
                  Toggle states ON/OFF and set exact Naira rider delivery rates and transit ETAs.
                </p>
              </div>
              <input
                type="text"
                value={stateFilterQuery}
                onChange={(e) => setStateFilterQuery(e.target.value)}
                placeholder="Filter state (e.g. Lagos, Abuja, Rivers)..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none sm:w-64"
              />
            </div>

            <div className="max-h-[420px] overflow-y-auto border-y border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-3">Deliver</th>
                    <th className="py-2.5 px-3">State</th>
                    <th className="py-2.5 px-3">Standard Rider Fee (₦)</th>
                    <th className="py-2.5 px-3">Express Fee (₦)</th>
                    <th className="py-2.5 pl-3">Delivery ETA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deliveryStates
                    .filter(
                      (s) =>
                        !stateFilterQuery.trim() ||
                        s.name.toLowerCase().includes(stateFilterQuery.trim().toLowerCase())
                    )
                    .map((st) => (
                      <tr
                        key={st.name}
                        className={st.enabled ? '' : 'opacity-50'}
                      >
                        <td className="py-2 pr-3">
                          <input
                            type="checkbox"
                            aria-label={`Enable delivery to ${st.name}`}
                            checked={st.enabled}
                            onChange={(e) =>
                              updateSingleState(st.name, { enabled: e.target.checked })
                            }
                            className="h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-950"
                          />
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-950 whitespace-nowrap">
                          {st.name}
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min={0}
                            step={500}
                            aria-label={`Standard rider fee for ${st.name}`}
                            value={st.standardFee}
                            onChange={(e) =>
                              updateSingleState(st.name, {
                                standardFee: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-8 w-28 rounded-md border border-slate-200 bg-white px-2 text-xs font-bold tabular-nums text-slate-950 focus:border-slate-950 focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min={0}
                            step={500}
                            aria-label={`Express fee for ${st.name}`}
                            value={st.expressFee}
                            onChange={(e) =>
                              updateSingleState(st.name, {
                                expressFee: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-8 w-28 rounded-md border border-slate-200 bg-white px-2 text-xs font-bold tabular-nums text-slate-950 focus:border-slate-950 focus:outline-none"
                          />
                        </td>
                        <td className="py-2 pl-3">
                          <input
                            type="text"
                            aria-label={`ETA for ${st.name}`}
                            value={st.eta}
                            onChange={(e) =>
                              updateSingleState(st.name, { eta: e.target.value })
                            }
                            className="h-8 w-28 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:border-slate-950 focus:outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Delivery States &amp; Rider Prices
            </button>
          </section>

          {/* Internal Delivery Riders Roster (Admin Dispatch Only — Never Shown Publicly) */}
          <section className="space-y-4 border-t border-slate-200 pt-6">
            <div>
              <h2 className="text-sm font-bold text-slate-950">
                Delivery Riders ({deliveryRiders.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Internal dispatch riders saved in Firestore for order fulfillment. Rider phone numbers are kept private in Admin and never displayed publicly on the storefront.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
              <input
                type="text"
                value={riderName}
                onChange={(e) => setRiderName(e.target.value)}
                placeholder="Rider name *"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
              />
              <input
                type="text"
                value={riderPhone}
                onChange={(e) => setRiderPhone(e.target.value)}
                placeholder="Rider phone *"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
              />
              <select
                value={riderState}
                onChange={(e) => setRiderState(e.target.value)}
                aria-label="Rider state"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-950 focus:border-slate-950 focus:outline-none"
              >
                {deliveryStates.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={riderVehicle}
                onChange={(e) => setRiderVehicle(e.target.value)}
                placeholder="Bike / Van"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddRider}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-950 bg-white px-3 text-xs font-semibold text-slate-950 hover:bg-slate-950 hover:text-white"
              >
                <Plus size={13} weight="bold" />
                <span>Add Rider</span>
              </button>
            </div>

            {deliveryRiders.length > 0 ? (
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {deliveryRiders.map((rider) => (
                  <div
                    key={rider.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold text-slate-950">{rider.name}</span>
                      <span className="text-slate-500">{rider.phone}</span>
                      <span className="text-slate-400">
                        {rider.state} &bull; {rider.vehicle}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleRider(rider.id)}
                        className="text-[11px] font-semibold text-slate-700 hover:text-slate-950"
                      >
                        {rider.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRider(rider.id)}
                        aria-label={`Remove ${rider.name}`}
                        className="text-slate-400 hover:text-slate-950"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="border-y border-slate-200 py-5 text-center text-xs text-slate-400">
                No dispatch riders added yet.
              </p>
            )}
          </section>
        </form>
      ) : null}

      {/* TAB 3: DISCOUNTS, DEALS & TRENDING CURATION */}
      {activeTab === 'curation' ? (
        <div className="space-y-10">
          {/* Product Discounts & Sale Tags Manager */}
          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-bold text-slate-950">
                  Product Discounts &amp; Sale Tags (
                  {
                    products.filter(
                      (p) =>
                        (p.compareAtPrice && p.compareAtPrice > p.finalPrice) ||
                        Boolean(p.discountBadge)
                    ).length
                  }{' '}
                  Active)
                </h2>
                <p className="text-xs text-slate-500">
                  Choose which items are discounted on the storefront. Applying a percentage automatically sets the strike-through price and Noma Blue -% badge.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setDiscountFilter('all')}
                    className={`rounded-full px-3 py-1 transition-colors ${
                      discountFilter === 'all'
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    All ({products.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountFilter('discounted')}
                    className={`rounded-full px-3 py-1 transition-colors ${
                      discountFilter === 'discounted'
                        ? 'bg-[#1049EB] text-white'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    Discounted
                  </button>
                </div>
                <input
                  type="text"
                  value={discountSearch}
                  onChange={(e) => setDiscountSearch(e.target.value)}
                  placeholder="Search product..."
                  className="h-8 w-44 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {products
                .filter((p) => {
                  const hasDiscount =
                    Boolean(p.compareAtPrice && p.compareAtPrice > p.finalPrice) ||
                    Boolean(p.discountBadge)
                  if (discountFilter === 'discounted' && !hasDiscount) return false
                  if (
                    discountSearch.trim() &&
                    !p.name.toLowerCase().includes(discountSearch.trim().toLowerCase())
                  ) {
                    return false
                  }
                  return true
                })
                .map((p) => {
                  const pct =
                    p.compareAtPrice && p.compareAtPrice > p.finalPrice
                      ? Math.round(((p.compareAtPrice - p.finalPrice) / p.compareAtPrice) * 100)
                      : 0
                  const isBusy = updatingDiscountId === p.id
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={p.image || '/images/catalog-banner-all.png'}
                          alt={p.name}
                          className="h-10 w-10 shrink-0 rounded-lg bg-[#F4F4F5] object-contain p-1"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="truncate text-xs font-bold text-slate-950">
                              {p.name}
                            </h4>
                            {pct > 0 ? (
                              <span className="shrink-0 rounded-full bg-[#1049EB] px-2 py-0.5 text-[10px] font-bold text-white">
                                -{pct}%
                              </span>
                            ) : p.discountBadge ? (
                              <span className="shrink-0 rounded-full bg-[#1049EB] px-2 py-0.5 text-[10px] font-bold text-white">
                                {p.discountBadge}
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-0.5 flex items-baseline gap-2 text-xs tabular-nums">
                            <span className="font-bold text-slate-900">
                              {formatNaira(p.finalPrice)}
                            </span>
                            {p.compareAtPrice && p.compareAtPrice > p.finalPrice ? (
                              <span className="text-[11px] text-slate-400 line-through">
                                {formatNaira(p.compareAtPrice)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {[10, 15, 20, 25, 30].map((val) => (
                          <button
                            key={val}
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleApplyProductDiscount(p.id, p.finalPrice, p.compareAtPrice, val)
                            }
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                              pct === val
                                ? 'bg-[#1049EB] text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-950 hover:text-slate-950'
                            }`}
                          >
                            -{val}%
                          </button>
                        ))}
                        {pct > 0 || p.discountBadge ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleClearProductDiscount(p.id, p.finalPrice, p.compareAtPrice)
                            }
                            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 transition-colors hover:border-rose-300 hover:bg-rose-50 disabled:opacity-40"
                          >
                            Clear
                          </button>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
            </div>
          </section>

          {/* Today's Best Deals */}
          <section className="space-y-4 border-t border-slate-200 pt-8">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-bold text-slate-950">
                  Today&apos;s Best Deals ({settings.todaysDealsProductIds.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Select products featured in the homepage deals section and set the countdown end time.
                </p>
              </div>
              <input
                type="datetime-local"
                aria-label="Deals countdown end time"
                value={
                  settings.todaysDealsEndTimestamp
                    ? new Date(
                        settings.todaysDealsEndTimestamp -
                          new Date().getTimezoneOffset() * 60000
                      )
                        .toISOString()
                        .slice(0, 16)
                    : ''
                }
                onChange={(e) => {
                  const newTs = new Date(e.target.value).getTime()
                  if (!Number.isNaN(newTs)) {
                    updateSettings({ todaysDealsEndTimestamp: newTs })
                    toast.success('Deals countdown updated.')
                  }
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-950 focus:border-slate-950 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => {
                const isSelected = settings.todaysDealsProductIds.includes(p.id)
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleDealProduct(p.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-slate-950 bg-[#F4F4F5]'
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={p.image || '/images/catalog-banner-all.png'}
                        alt={p.name}
                        className="h-9 w-9 shrink-0 rounded-lg bg-[#F4F4F5] object-contain p-1"
                      />
                      <div className="min-w-0">
                        <h4 className="truncate text-xs font-semibold text-slate-950">
                          {p.name}
                        </h4>
                        <span className="text-[11px] font-bold tabular-nums text-slate-500">
                          {formatNaira(p.finalPrice)}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-slate-950 bg-slate-950 text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {isSelected ? <Check size={11} weight="bold" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Trending Now */}
          <section className="space-y-4 border-t border-slate-200 pt-8">
            <div>
              <h2 className="text-sm font-bold text-slate-950">
                Trending Now ({settings.trendingProductIds.length})
              </h2>
              <p className="text-xs text-slate-500">
                Select products featured in the homepage Trending Now grid.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => {
                const isTrending = settings.trendingProductIds.includes(p.id)
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleTrendingProduct(p.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                      isTrending
                        ? 'border-slate-950 bg-[#F4F4F5]'
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={p.image || '/images/catalog-banner-all.png'}
                        alt={p.name}
                        className="h-9 w-9 shrink-0 rounded-lg bg-[#F4F4F5] object-contain p-1"
                      />
                      <div className="min-w-0">
                        <h4 className="truncate text-xs font-semibold text-slate-950">
                          {p.name}
                        </h4>
                        <span className="text-[11px] font-bold tabular-nums text-slate-500">
                          {formatNaira(p.finalPrice)}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isTrending
                          ? 'border-slate-950 bg-slate-950 text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {isTrending ? <Check size={11} weight="bold" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 3: BANNERS */}
      {activeTab === 'banners' ? (
        <div className="space-y-8">
          {/* Catalog Header Banner */}
          <section className="flex flex-col gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-center">
            <img
              src={
                allProductsBannerPreview ||
                settings.allProductsBannerImage ||
                '/images/catalog-banner-all.png'
              }
              alt="Catalog Header Banner"
              className="h-28 w-full rounded-xl bg-[#F4F4F5] object-cover sm:w-56"
            />
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-slate-950">
                All Products Catalog Header Image
              </h2>
              <p className="text-xs text-slate-500">
                Displayed at the top of the `/catalog` page.
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 hover:border-slate-950">
                <UploadSimple size={14} />
                <span>Upload New Banner</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAllProductsBannerUpload}
                  className="hidden"
                />
              </label>
            </div>
          </section>

          {/* Editorial Collection Banners */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-950">
                  Featured Collection Banners
                </h2>
                <p className="text-xs text-slate-500">
                  Editorial collection cards displayed on the storefront homepage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddBanner(!showAddBanner)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus size={14} weight="bold" />
                <span>Add Banner</span>
              </button>
            </div>

            {showAddBanner ? (
              <form
                onSubmit={handleCreateBanner}
                className="space-y-4 border-y border-slate-200 py-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={newBannerTitle}
                      onChange={(e) => setNewBannerTitle(e.target.value)}
                      placeholder="Modern Kitchen & Dining"
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Subtitle
                    </label>
                    <input
                      type="text"
                      value={newBannerSubtitle}
                      onChange={(e) => setNewBannerSubtitle(e.target.value)}
                      placeholder="Commercial blenders and cookware"
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Badge
                    </label>
                    <input
                      type="text"
                      value={newBannerBadge}
                      onChange={(e) => setNewBannerBadge(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Destination Link
                    </label>
                    <select
                      value={newBannerTargetUrl}
                      onChange={(e) => setNewBannerTargetUrl(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
                    >
                      {publicPageOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:border-slate-950">
                    <UploadSimple size={14} />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerFileUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={newBannerImageUrl}
                    onChange={(e) => setNewBannerImageUrl(e.target.value)}
                    placeholder="Or paste image URL..."
                    className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddBanner(false)}
                    className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-950 px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Save Banner
                  </button>
                </div>
              </form>
            ) : null}

            <div className="divide-y divide-slate-200">
              {settings.heroBanners.map((banner) => (
                <div
                  key={banner.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={banner.imageUrl || '/images/catalog-banner-all.png'}
                      alt={banner.title}
                      className="h-12 w-20 shrink-0 rounded-lg bg-[#F4F4F5] object-cover"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-slate-950">{banner.title}</h4>
                      <p className="text-[11px] text-slate-500">
                        {banner.subtitle} &bull; {banner.targetUrl}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      deleteHeroBanner(banner.id)
                      toast.success('Banner removed')
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-400 hover:border-slate-950 hover:text-slate-950"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 4: CONTACT & ANNOUNCEMENT */}
      {activeTab === 'contact' ? (
        <form onSubmit={handleSaveContact} className="max-w-2xl space-y-5">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600">
                Top Bar Message
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={announcementActive}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      announcementActive: e.target.checked,
                    }))
                  }
                  className="h-3.5 w-3.5 rounded border-slate-300 text-slate-950 focus:ring-slate-950"
                />
                <span>Active</span>
              </label>
            </div>
            <input
              type="text"
              value={announcementText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, announcementText: e.target.value }))
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                WhatsApp Number
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                }
                placeholder="2348030006662"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Support Phone
              </label>
              <input
                type="text"
                value={supportPhone}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, supportPhone: e.target.value }))
                }
                placeholder="+234 803 000 6662"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Support Email
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, supportEmail: e.target.value }))
                }
                placeholder="support@shopnoma.com.ng"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-950 focus:border-slate-950 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Save Contact Settings
          </button>
        </form>
      ) : null}

      {/* TAB 5: LAUNCH CLEANUP / CLEAR TEST DATA */}
      {activeTab === 'cleanup' ? (
        <form onSubmit={handleRunCleanup} className="max-w-2xl space-y-6">
          <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
            <div className="flex items-start gap-3">
              <Warning size={18} weight="bold" className="mt-0.5 shrink-0 text-rose-600" />
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-slate-950">
                  Pre-Launch Test Data Cleanup
                </h2>
                <p className="text-xs leading-relaxed text-slate-600">
                  Permanently remove test records from Firestore before opening Noma to the public.
                  Your <strong>Admin accounts, Categories, Delivery States/Fees, Suppliers, and Kora/Gemini settings</strong> are always protected and will never be deleted.
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <span className="block text-xs font-bold text-slate-950">
                  Clear All Orders ({orders.length})
                </span>
                <span className="text-[11px] text-slate-500">
                  Removes all test checkout orders from Firestore and resets guest order history.
                </span>
              </div>
              <input
                type="checkbox"
                checked={cleanupTargets.orders}
                onChange={(e) =>
                  setCleanupTargets((prev) => ({ ...prev, orders: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-950"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <span className="block text-xs font-bold text-slate-950">
                  Clear All Product Reviews ({reviews.length})
                </span>
                <span className="text-[11px] text-slate-500">
                  Removes all test customer ratings and product reviews.
                </span>
              </div>
              <input
                type="checkbox"
                checked={cleanupTargets.reviews}
                onChange={(e) =>
                  setCleanupTargets((prev) => ({ ...prev, reviews: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-950"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <span className="block text-xs font-bold text-slate-950">
                  Clear Customer Feedback &amp; Support Inbox
                </span>
                <span className="text-[11px] text-slate-500">
                  Removes all test messages submitted through the storefront support form.
                </span>
              </div>
              <input
                type="checkbox"
                checked={cleanupTargets.feedback}
                onChange={(e) =>
                  setCleanupTargets((prev) => ({ ...prev, feedback: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-950"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <span className="block text-xs font-bold text-rose-700">
                  Clear All Products ({products.length}) — Optional
                </span>
                <span className="text-[11px] text-slate-500">
                  Leave unchecked if you already uploaded real products you want to keep.
                </span>
              </div>
              <input
                type="checkbox"
                checked={cleanupTargets.products}
                onChange={(e) =>
                  setCleanupTargets((prev) => ({ ...prev, products: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-600"
              />
            </label>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F4F4F5]/60 p-4">
            <label htmlFor="cleanup-confirm" className="block text-xs font-semibold text-slate-700">
              Type <span className="font-mono font-bold text-slate-950">CLEAR</span> to permanently delete the selected records:
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="cleanup-confirm"
                type="text"
                value={cleanupConfirmText}
                onChange={(e) => setCleanupConfirmText(e.target.value)}
                placeholder="Type CLEAR"
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold uppercase text-slate-950 placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 focus:border-rose-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={clearingData || cleanupConfirmText.trim().toUpperCase() !== 'CLEAR'}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash size={14} weight="bold" />
                <span>{clearingData ? 'Clearing...' : 'Clear Selected Test Data'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* TAB: PROMO CODES & ANALYTICS PIXELS */}
      {activeTab === 'promos' ? (
        <div className="max-w-3xl space-y-8">
          {/* Promo / Discount Codes Manager */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div>
              <h2 className="text-sm font-bold text-slate-950">Checkout Promo &amp; Discount Codes</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Create launch codes, influencer codes, or free-shipping promos. Shoppers can enter
                these directly in Checkout.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input
                type="text"
                value={newPromoCode}
                onChange={(e) => setNewPromoCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                placeholder="Code (e.g. NOMA10)"
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold uppercase text-slate-950 focus:border-slate-950 focus:bg-white focus:outline-none sm:col-span-3"
              />
              <select
                value={newPromoType}
                onChange={(e) =>
                  setNewPromoType(e.target.value as 'percent' | 'fixed' | 'free-shipping')
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-950 focus:border-slate-950 focus:bg-white focus:outline-none sm:col-span-3"
              >
                <option value="percent">% Off Order</option>
                <option value="fixed">Fixed ₦ Off</option>
                <option value="free-shipping">Free Shipping</option>
              </select>
              <input
                type="number"
                min={0}
                disabled={newPromoType === 'free-shipping'}
                value={newPromoType === 'free-shipping' ? 0 : newPromoValue}
                onChange={(e) => setNewPromoValue(Number(e.target.value) || 0)}
                placeholder={newPromoType === 'percent' ? '10 (%)' : '5000 (₦)'}
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-950 focus:border-slate-950 focus:bg-white focus:outline-none disabled:opacity-40 sm:col-span-2"
              />
              <input
                type="number"
                min={0}
                value={newPromoMin}
                onChange={(e) => setNewPromoMin(Number(e.target.value) || 0)}
                placeholder="Min ₦"
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-950 focus:border-slate-950 focus:bg-white focus:outline-none sm:col-span-2"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newPromoCode.trim().toUpperCase()
                  if (!clean) {
                    toast.error('Enter a promo code first.')
                    return
                  }
                  const existing = settings.promoCodes || []
                  if (existing.some((p) => p.code.toUpperCase() === clean)) {
                    toast.error(`Code ${clean} already exists.`)
                    return
                  }
                  const nextItem: PromoCode = {
                    code: clean,
                    label:
                      newPromoLabel.trim() ||
                      (newPromoType === 'free-shipping'
                        ? 'Free Delivery'
                        : newPromoType === 'percent'
                          ? `${newPromoValue}% Off`
                          : `${formatNaira(newPromoValue)} Off`),
                    type: newPromoType,
                    value: newPromoType === 'free-shipping' ? 0 : Math.max(1, newPromoValue),
                    minOrderAmount: Math.max(0, newPromoMin),
                    active: true,
                  }
                  updateSettings({ promoCodes: [nextItem, ...existing] })
                  setNewPromoCode('')
                  setNewPromoLabel('')
                  toast.success(`Promo code ${clean} created live.`)
                }}
                className="inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-slate-950 px-3 text-xs font-semibold text-white hover:bg-slate-800 sm:col-span-2"
              >
                <Plus size={14} weight="bold" />
                <span>Add</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {(settings.promoCodes || []).length === 0 ? (
                <p className="p-4 text-xs text-slate-500">No promo codes configured yet.</p>
              ) : (
                (settings.promoCodes || []).map((promo) => (
                  <div
                    key={promo.code}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-950">
                          {promo.code}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            promo.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {promo.active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {promo.type === 'free-shipping'
                          ? 'Free Delivery'
                          : promo.type === 'percent'
                            ? `${promo.value}% off subtotal`
                            : `${formatNaira(promo.value)} off`}{' '}
                        {promo.minOrderAmount > 0
                          ? `• Min order ${formatNaira(promo.minOrderAmount)}`
                          : '• No minimum'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = (settings.promoCodes || []).map((p) =>
                            p.code === promo.code ? { ...p, active: !p.active } : p,
                          )
                          updateSettings({ promoCodes: next })
                          toast.success(`${promo.code} ${promo.active ? 'paused' : 'activated'}.`)
                        }}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:border-slate-950"
                      >
                        {promo.active ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (settings.promoCodes || []).filter(
                            (p) => p.code !== promo.code,
                          )
                          updateSettings({ promoCodes: next })
                          toast.success(`Removed ${promo.code}.`)
                        }}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        aria-label={`Delete ${promo.code}`}
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Analytics & Ad Pixels */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateSettings({
                gaMeasurementId: (draft.gaMeasurementId ?? settings.gaMeasurementId ?? '').trim(),
                metaPixelId: (draft.metaPixelId ?? settings.metaPixelId ?? '').trim(),
                tiktokPixelId: (draft.tiktokPixelId ?? settings.tiktokPixelId ?? '').trim(),
              })
              toast.success('Analytics & Ad Pixels saved live.')
            }}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-950">
                Analytics &amp; Ad Tracking Pixels
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Paste your tracking IDs to automatically fire PageView, AddToCart, InitiateCheckout,
                and Purchase events across Instagram, TikTok, and Google Ads.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Google Analytics 4 ID
                </label>
                <input
                  type="text"
                  value={draft.gaMeasurementId ?? settings.gaMeasurementId ?? ''}
                  onChange={(e) => setDraft((p) => ({ ...p, gaMeasurementId: e.target.value }))}
                  placeholder="G-XXXXXXXXXX"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-950 focus:border-slate-950 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Meta / Instagram Pixel ID
                </label>
                <input
                  type="text"
                  value={draft.metaPixelId ?? settings.metaPixelId ?? ''}
                  onChange={(e) => setDraft((p) => ({ ...p, metaPixelId: e.target.value }))}
                  placeholder="123456789012345"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-950 focus:border-slate-950 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  TikTok Pixel ID
                </label>
                <input
                  type="text"
                  value={draft.tiktokPixelId ?? settings.tiktokPixelId ?? ''}
                  onChange={(e) => setDraft((p) => ({ ...p, tiktokPixelId: e.target.value }))}
                  placeholder="CXXXXXXXXXXXXXXXXX"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-950 focus:border-slate-950 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1049EB] px-5 text-xs font-semibold text-white hover:bg-[#0B3AC0]"
            >
              <Check size={14} weight="bold" />
              <span>Save Tracking Pixels</span>
            </button>
          </form>
        </div>
      ) : null}
    </div>
  )
}
