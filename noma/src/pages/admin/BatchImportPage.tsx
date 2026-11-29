import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowsLeftRight,
  CheckCircle,
  Gear,
  Pause,
  Play,
  Sparkle,
  SpinnerGap,
  Trash,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { AdminTitle } from '../../components/admin/AdminTitle'
import {
  GeminiAllKeysExhaustedError,
  runGeminiProductStudio,
} from '../../services/ai/geminiProductStudio'
import { storageService } from '../../services/firebase/storageService'
import { useAdminStore, type BatchImportSettings } from '../../store/adminStore'
import { useProductStore } from '../../store/productStore'
import { useSupplierStore } from '../../store/supplierStore'
import type { CategoryId } from '../../types/commerce'
import { formatNaira } from '../../utils/pricing'

type BatchItemStatus = 'queued' | 'processing' | 'ready' | 'publishing' | 'published' | 'error'

interface BatchProductItem {
  id: string
  files: File[]
  previews: string[]
  uploadedUrls: string[]
  status: BatchItemStatus
  errorMessage?: string
  name: string
  brand: string
  category: CategoryId
  subCategory: string
  description: string
  keyFeatures: string[]
  whatsInTheBox: string[]
  badge: string
  basePrice: number
  finalPrice: number
  stockQty: number
  supplierId: string
  supplierName: string
  usedKeyLabel?: string
  publishedProductId?: string
}

const DEFAULT_BATCH_SETTINGS: BatchImportSettings = {
  imagesPerProduct: 2,
  concurrency: 2,
  defaultSupplierId: '',
  defaultBasePrice: 0,
  defaultStockQty: 15,
  skipSizes: true,
  autoAssignBadge: true,
  autoPublish: false,
  delaySeconds: 1,
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export const BatchImportPage: React.FC = () => {
  const { categories, addProduct, deleteProduct } = useProductStore()
  const { suppliers } = useSupplierStore()
  const { settings, updateSettings } = useAdminStore()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const pauseRef = useRef(false)
  const runningRef = useRef(false)
  const batchSeqRef = useRef(0)
  const itemsRef = useRef<BatchProductItem[]>([])
  const deletedIdsRef = useRef<Set<string>>(new Set())

  // Effective batch settings (auto-defaults to sole supplier e.g. Chinwe if none explicitly chosen)
  const batchConfig: BatchImportSettings = useMemo(() => {
    const saved = settings.batchImport
    const autoSupplierId =
      saved?.defaultSupplierId || (suppliers.length === 1 ? suppliers[0].id : '')
    return {
      ...DEFAULT_BATCH_SETTINGS,
      ...saved,
      defaultSupplierId: autoSupplierId,
    }
  }, [settings.batchImport, suppliers])

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [rawFiles, setRawFiles] = useState<File[]>([])
  const [items, setItems] = useState<BatchProductItem[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [isPublishingAll, setIsPublishingAll] = useState(false)
  const [batchHaltedReason, setBatchHaltedReason] = useState<string | null>(null)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const defaultSupplierObj = useMemo(() => {
    if (batchConfig.defaultSupplierId) {
      return suppliers.find((s) => s.id === batchConfig.defaultSupplierId) || null
    }
    return suppliers.length === 1 ? suppliers[0] : null
  }, [batchConfig.defaultSupplierId, suppliers])

  const saveBatchSetting = (patch: Partial<BatchImportSettings>) => {
    updateSettings({
      batchImport: {
        ...batchConfig,
        ...patch,
      },
    })
  }

  // Build grouped product pairs whenever new files are added or imagesPerProduct changes (only while idle & no items scanned yet)
  const buildGroupsFromFiles = (files: File[], perProduct: number) => {
    // Revoke previous object URLs
    setItems((prev) => {
      prev.forEach((it) => it.previews.forEach((url) => URL.revokeObjectURL(url)))
      return prev
    })

    const defaultCat = (categories[0]?.id as CategoryId) || 'general'
    const defaultCatMarkup = categories[0]?.defaultMarkupPercent ?? 20
    const initBase = batchConfig.defaultBasePrice || 0
    const initFinal =
      initBase > 0 ? Math.round(initBase * (1 + defaultCatMarkup / 100)) : 0

    const grouped: BatchProductItem[] = []
    batchSeqRef.current += 1
    const seq = batchSeqRef.current
    for (let i = 0; i < files.length; i += perProduct) {
      const slice = files.slice(i, i + perProduct)
      grouped.push({
        id: `batch-${seq}-${i}`,
        files: slice,
        previews: slice.map((f) => URL.createObjectURL(f)),
        uploadedUrls: [],
        status: 'queued',
        name: '',
        brand: 'Noma Select',
        category: defaultCat,
        subCategory: '',
        description: '',
        keyFeatures: [],
        whatsInTheBox: [],
        badge: batchConfig.autoAssignBadge ? 'New Arrival' : '',
        basePrice: initBase,
        finalPrice: initFinal,
        stockQty: batchConfig.defaultStockQty || 15,
        supplierId: defaultSupplierObj?.id || '',
        supplierName: defaultSupplierObj?.name || '',
      })
    }
    setItems(grouped)
  }

  useEffect(() => {
    return () => {
      items.forEach((it) => it.previews.forEach((u) => URL.revokeObjectURL(u)))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFilesSelected = (selected: FileList | null) => {
    if (!selected || selected.length === 0) return
    const imageFiles = Array.from(selected)
      .filter((f) => f.type.startsWith('image/'))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))

    if (imageFiles.length === 0) {
      toast.error('Please select image files (JPG, PNG, WEBP).')
      return
    }

    const nextFiles = [...rawFiles, ...imageFiles]
    setRawFiles(nextFiles)
    buildGroupsFromFiles(nextFiles, batchConfig.imagesPerProduct)
    toast.success(
      `Loaded ${imageFiles.length} image(s) → ${Math.ceil(
        nextFiles.length / batchConfig.imagesPerProduct,
      )} product group(s) (${batchConfig.imagesPerProduct} image${
        batchConfig.imagesPerProduct > 1 ? 's' : ''
      } per product).`,
    )
  }

  const handleImagesPerProductChange = (count: number) => {
    saveBatchSetting({ imagesPerProduct: count })
    if (rawFiles.length > 0 && !isRunning) {
      const hasProcessed = items.some((i) => i.status !== 'queued')
      if (!hasProcessed) {
        buildGroupsFromFiles(rawFiles, count)
      }
    }
  }

  const swapItemImages = (itemId: string) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId || it.files.length < 2) return it
        const nextFiles = [it.files[1], it.files[0], ...it.files.slice(2)]
        const nextPreviews = [it.previews[1], it.previews[0], ...it.previews.slice(2)]
        const nextUploaded =
          it.uploadedUrls.length >= 2
            ? [it.uploadedUrls[1], it.uploadedUrls[0], ...it.uploadedUrls.slice(2)]
            : it.uploadedUrls
        return { ...it, files: nextFiles, previews: nextPreviews, uploadedUrls: nextUploaded }
      }),
    )
  }

  const updateItemField = (itemId: string, patch: Partial<BatchProductItem>) => {
    if (deletedIdsRef.current.has(itemId)) return
    setItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, ...patch } : it)))
  }

  const removeItem = async (itemId: string) => {
    const target = itemsRef.current.find((i) => i.id === itemId)
    if (!target) return

    // Mark deleted immediately so in-flight async steps or Publish All can never resurrect it
    deletedIdsRef.current.add(itemId)
    target.previews.forEach((u) => URL.revokeObjectURL(u))

    // Remove its files from rawFiles too so adding more photos never brings it back
    const filesToRemove = new Set(target.files)
    setRawFiles((prev) => prev.filter((f) => !filesToRemove.has(f)))
    setItems((prev) => prev.filter((i) => i.id !== itemId))

    // If this batch item was already published to Firestore, delete the live product as well
    if (target.status === 'published' && target.publishedProductId) {
      try {
        await deleteProduct(target.publishedProductId)
        toast.success(`Removed "${target.name}" from batch and deleted from store.`)
      } catch (err) {
        console.error('Failed to delete published batch product:', err)
        toast.error('Removed from batch list, but could not delete from store.')
      }
    } else {
      toast.success(target.name ? `Removed "${target.name}" from batch.` : 'Item removed from batch.')
    }
  }

  const clearQueue = () => {
    if (isRunning) return
    itemsRef.current.forEach((it) => {
      deletedIdsRef.current.add(it.id)
      it.previews.forEach((u) => URL.revokeObjectURL(u))
    })
    setRawFiles([])
    setItems([])
    setBatchHaltedReason(null)
  }

  const publishSingleItem = async (item: BatchProductItem): Promise<boolean> => {
    if (!item.name.trim()) {
      toast.error('Product needs a title before publishing.')
      return false
    }
    if (!item.uploadedUrls.length) {
      toast.error('Images must be uploaded first.')
      return false
    }
    if (item.finalPrice <= 0) {
      toast.error(`Enter a Base Cost or Retail Price for "${item.name}".`)
      return false
    }

    updateItemField(item.id, { status: 'publishing' })
    try {
      const slugBase = item.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      const created = await addProduct({
        name: item.name.trim(),
        slug: `${slugBase}-${Date.now().toString(36).slice(-4)}`,
        brand: item.brand.trim() || 'Noma Select',
        category: item.category,
        subCategory: item.subCategory || '',
        supplierId: item.supplierId || defaultSupplierObj?.id || '',
        supplierName: item.supplierName || defaultSupplierObj?.name || '',
        basePrice: Number(item.basePrice) || 0,
        finalPrice: Number(item.finalPrice) || 0,
        compareAtPrice: 0,
        stockQty: Number(item.stockQty) || batchConfig.defaultStockQty || 15,
        badge: batchConfig.autoAssignBadge ? item.badge.trim() : '',
        discountBadge: '',
        bulky: false,
        image: item.uploadedUrls[0],
        images: item.uploadedUrls,
        description: item.description.trim(),
        specs: item.keyFeatures,
        keyFeatures: item.keyFeatures,
        whatsInTheBox: item.whatsInTheBox,
        sizes: [], // Intentionally skipped for manual stock-taking later
        rating: 0,
        reviewsCount: 0,
      })
      updateItemField(item.id, { status: 'published', publishedProductId: created.id })
      return true
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to publish product'
      updateItemField(item.id, { status: 'error', errorMessage: msg })
      return false
    }
  }

  const processOneItem = async (
    item: BatchProductItem,
  ): Promise<'ok' | 'all_keys_exhausted' | 'error'> => {
    if (deletedIdsRef.current.has(item.id)) return 'ok'
    updateItemField(item.id, { status: 'processing', errorMessage: undefined })
    try {
      // 1. Upload all images in this product group to Cloudflare R2
      const uploadedUrls =
        item.uploadedUrls.length === item.files.length
          ? item.uploadedUrls
          : await Promise.all(
              item.files.map((file) => storageService.uploadImage(file, 'products')),
            )

      if (deletedIdsRef.current.has(item.id)) return 'ok'

      // 2. Scan main image (#1) with Gemini Vision (iterates Key 1 → Key N automatically)
      const ai = await runGeminiProductStudio({
        file: item.files[0],
        categories,
        apiKey: settings.geminiApiKey,
        extraApiKeys: settings.geminiApiKeys || [],
      })

      if (deletedIdsRef.current.has(item.id)) return 'ok'

      const matchedCatObj = categories.find((c) => c.id === ai.category) || categories[0]
      const markupPct = matchedCatObj?.defaultMarkupPercent ?? 20
      const baseCost = item.basePrice || batchConfig.defaultBasePrice || 0
      const retailPrice =
        item.finalPrice > 0
          ? item.finalPrice
          : baseCost > 0
            ? Math.round(baseCost * (1 + markupPct / 100))
            : 0

      const enriched: BatchProductItem = {
        ...item,
        uploadedUrls,
        name: ai.name || 'Untitled Product',
        brand: ai.brand || 'Noma Select',
        category: (ai.category as CategoryId) || item.category,
        subCategory: ai.subCategory || '',
        description: ai.description || '',
        keyFeatures: ai.keyFeatures || [],
        whatsInTheBox: ai.whatsInTheBox || [],
        badge: batchConfig.autoAssignBadge ? ai.badge || 'New Arrival' : '',
        basePrice: baseCost,
        finalPrice: retailPrice,
        stockQty: item.stockQty || batchConfig.defaultStockQty || 15,
        supplierId: item.supplierId || defaultSupplierObj?.id || '',
        supplierName: item.supplierName || defaultSupplierObj?.name || '',
        usedKeyLabel: ai.usedKeyLabel,
        status: 'ready',
      }

      updateItemField(item.id, enriched)

      if (batchConfig.autoPublish && enriched.finalPrice > 0) {
        await publishSingleItem(enriched)
      }
      return 'ok'
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Scan failed'
      updateItemField(item.id, { status: 'error', errorMessage: msg })
      if (err instanceof GeminiAllKeysExhaustedError) {
        return 'all_keys_exhausted'
      }
      return 'error'
    }
  }

  const runSequentialPipeline = async () => {
    if (runningRef.current) return
    const pendingIds = itemsRef.current
      .filter((it) => it.status === 'queued' || it.status === 'error')
      .map((it) => it.id)

    if (pendingIds.length === 0) {
      toast.info('No queued products left to scan.')
      return
    }

    const workerCount = Math.max(
      1,
      Math.min(10, Number(batchConfig.concurrency) || 2, pendingIds.length),
    )

    runningRef.current = true
    pauseRef.current = false
    setIsRunning(true)
    setIsPaused(false)
    setBatchHaltedReason(null)

    let nextIndex = 0
    let haltedByExhaustedKeys = false

    const workerLoop = async (workerIndex: number) => {
      // Stagger worker starts slightly (250ms apart) so each worker hits a distinct Gemini key
      if (workerIndex > 0) {
        await sleep(workerIndex * 250)
      }

      while (runningRef.current) {
        while (pauseRef.current && runningRef.current) {
          await sleep(350)
        }
        if (!runningRef.current) break

        const currentIdx = nextIndex
        if (currentIdx >= pendingIds.length) break
        nextIndex += 1

        const targetId = pendingIds[currentIdx]
        if (deletedIdsRef.current.has(targetId)) continue

        const snapshot = itemsRef.current.find((i) => i.id === targetId)
        if (!snapshot || snapshot.status === 'published') continue

        const outcome = await processOneItem(snapshot)
        if (outcome === 'all_keys_exhausted') {
          if (!haltedByExhaustedKeys) {
            haltedByExhaustedKeys = true
            runningRef.current = false
            const reason =
              'All Gemini API keys were tried and failed/exhausted. The entire batch was stopped automatically so remaining items stay queued.'
            setBatchHaltedReason(reason)
            toast.error(reason)
          }
          break
        }

        // Brief pacing before this worker picks up its next product
        if (nextIndex < pendingIds.length && batchConfig.delaySeconds > 0 && runningRef.current) {
          await sleep(batchConfig.delaySeconds * 1000)
        }
      }
    }

    await Promise.all(Array.from({ length: workerCount }, (_, idx) => workerLoop(idx)))

    runningRef.current = false
    setIsRunning(false)
    setIsPaused(false)
    if (!haltedByExhaustedKeys) {
      toast.success(`Batch scan complete (${workerCount} parallel worker${workerCount > 1 ? 's' : ''})!`)
    }
  }

  const togglePause = () => {
    pauseRef.current = !pauseRef.current
    setIsPaused(pauseRef.current)
  }

  const handlePublishAllReady = async () => {
    const readyItems = itemsRef.current.filter(
      (it) => it.status === 'ready' && !deletedIdsRef.current.has(it.id),
    )
    if (readyItems.length === 0) {
      toast.info('No scanned products are waiting to publish.')
      return
    }
    const missingPrice = readyItems.filter((it) => it.finalPrice <= 0)
    if (missingPrice.length > 0) {
      toast.error(
        `${missingPrice.length} product(s) still need a Base Cost / Retail Price before publishing.`,
      )
      return
    }

    setIsPublishingAll(true)
    let publishedCount = 0
    for (const item of readyItems) {
      if (deletedIdsRef.current.has(item.id)) continue
      const latest = itemsRef.current.find((i) => i.id === item.id) || item
      const ok = await publishSingleItem(latest)
      if (ok) publishedCount++
    }
    setIsPublishingAll(false)
    toast.success(`Published ${publishedCount} product(s) live to storefront!`)
  }

  const stats = useMemo(() => {
    const total = items.length
    const done = items.filter(
      (i) => i.status === 'ready' || i.status === 'published',
    ).length
    const ready = items.filter((i) => i.status === 'ready').length
    const published = items.filter((i) => i.status === 'published').length
    const failed = items.filter((i) => i.status === 'error').length
    const pct = total > 0 ? Math.round((done / total) * 100) : 0
    return { total, done, ready, published, failed, pct }
  }, [items])

  return (
    <div className="flex flex-col gap-6 pb-16">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/admin/products"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-950"
          >
            <ArrowLeft size={14} />
            <span>Back to Products</span>
          </Link>
          <AdminTitle
            title="Bulk Batch Product Importer"
            detail="Upload photos in bulk, pair them automatically (e.g. 2 per product), and let Gemini AI scan, categorize, and subcategorize them sequentially one by one."
          />
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors ${
            settingsOpen
              ? 'border-slate-950 bg-slate-950 text-white'
              : 'border-slate-200 bg-white text-slate-800 hover:border-slate-950'
          }`}
        >
          <Gear size={16} />
          <span>Batch Settings</span>
        </button>
      </div>

      {/* Persistent Batch Settings Panel */}
      {settingsOpen ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-950">Batch Pipeline Settings</h2>
              <p className="text-xs text-slate-500">
                Saved automatically for future bulk uploads.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Auto-saved to Settings
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Images Per Product
              </label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleImagesPerProductChange(num)}
                    className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
                      batchConfig.imagesPerProduct === num
                        ? 'bg-[#1049EB] text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                2 = main + 2nd photo (100 imgs → 50 items)
              </p>
            </div>

            <div>
              <label
                htmlFor="batch-concurrency"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Parallel Products (Keys)
              </label>
              <select
                id="batch-concurrency"
                value={batchConfig.concurrency || 2}
                onChange={(e) =>
                  saveBatchSetting({ concurrency: Math.max(1, Math.min(10, Number(e.target.value))) })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-950 focus:border-[#1049EB] focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} product{n > 1 ? 's' : ''} at a time ({n} key{n > 1 ? 's' : ''})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-400">
                Set to 10 to run all 10 keys simultaneously
              </p>
            </div>

            <div>
              <label
                htmlFor="batch-supplier"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Default Supplier
              </label>
              <select
                id="batch-supplier"
                value={batchConfig.defaultSupplierId || ''}
                onChange={(e) => saveBatchSetting({ defaultSupplierId: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-950 focus:border-[#1049EB] focus:outline-none"
              >
                <option value="">
                  {suppliers.length === 1 ? `${suppliers[0].name} (Auto)` : 'Select supplier'}
                </option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="batch-base-cost"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Default Base Cost (₦)
              </label>
              <input
                id="batch-base-cost"
                type="number"
                min={0}
                step={500}
                placeholder="0"
                value={batchConfig.defaultBasePrice === 0 ? '' : batchConfig.defaultBasePrice}
                onChange={(e) => {
                  const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value))
                  saveBatchSetting({ defaultBasePrice: Number.isNaN(val) ? 0 : val })
                }}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Leave 0 to enter price per item in review
              </p>
            </div>

            <div>
              <label
                htmlFor="batch-stock"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Default Stock Qty &amp; Pacing
              </label>
              <div className="flex gap-2">
                <input
                  id="batch-stock"
                  type="number"
                  min={1}
                  value={batchConfig.defaultStockQty}
                  onChange={(e) =>
                    saveBatchSetting({ defaultStockQty: Math.max(1, Number(e.target.value)) })
                  }
                  className="h-9 w-1/2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-950 focus:border-[#1049EB] focus:outline-none"
                  title="Default Stock Qty"
                />
                <select
                  value={batchConfig.delaySeconds}
                  onChange={(e) => saveBatchSetting({ delaySeconds: Number(e.target.value) })}
                  className="h-9 w-1/2 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-950 focus:border-[#1049EB] focus:outline-none"
                  title="Delay between sequential scans"
                >
                  <option value={0}>0s (Fastest)</option>
                  <option value={1}>1s pace</option>
                  <option value={2}>2s pace</option>
                  <option value={3}>3s pace</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4 text-xs text-slate-700">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={batchConfig.skipSizes}
                onChange={(e) => saveBatchSetting({ skipSizes: e.target.checked })}
                className="h-4 w-4 rounded accent-[#1049EB]"
              />
              <span>Skip sizes (add manually later during stock-taking)</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={batchConfig.autoAssignBadge}
                onChange={(e) => saveBatchSetting({ autoAssignBadge: e.target.checked })}
                className="h-4 w-4 rounded accent-[#1049EB]"
              />
              <span>Auto-assign badge based on product type</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={batchConfig.autoPublish}
                onChange={(e) => saveBatchSetting({ autoPublish: e.target.checked })}
                className="h-4 w-4 rounded accent-[#1049EB]"
              />
              <span>Auto-publish immediately when Base Cost &gt; ₦0</span>
            </label>
          </div>
        </section>
      ) : null}

      {/* Upload Dropzone */}
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center sm:p-8">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            handleFilesSelected(e.target.files)
            e.target.value = ''
          }}
          className="hidden"
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F4F5] text-slate-900">
          <UploadSimple size={22} weight="bold" />
        </div>

        <h2 className="mt-3 text-base font-bold text-slate-950">
          Select product photos in bulk
        </h2>
        <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-slate-500">
          Currently pairing{' '}
          <strong className="text-slate-900">
            {batchConfig.imagesPerProduct} photo{batchConfig.imagesPerProduct > 1 ? 's' : ''} per
            product
          </strong>{' '}
          (photo 1 = main cover, photo 2 = secondary angle). Default supplier:{' '}
          <strong className="text-slate-900">{defaultSupplierObj?.name || 'None selected'}</strong>
          . Sizes skipped automatically.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-6 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            <UploadSimple size={15} weight="bold" />
            <span>{items.length > 0 ? 'Add More Photos' : 'Choose Photos from Device'}</span>
          </button>

          {items.length > 0 && !isRunning ? (
            <button
              type="button"
              onClick={clearQueue}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 hover:border-rose-300 hover:text-rose-600"
            >
              <Trash size={14} />
              <span>Clear Queue</span>
            </button>
          ) : null}
        </div>
      </section>

      {/* Live Progress & Controls Bar */}
      {items.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2.5 text-sm font-bold text-slate-950">
                <span>
                  {stats.total} Product{stats.total === 1 ? '' : 's'} in Queue
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  · {stats.done} scanned · {stats.published} published
                  {stats.failed > 0 ? ` · ${stats.failed} failed` : ''}
                </span>
              </div>
              <div className="mt-2 h-2 w-full max-w-md overflow-hidden rounded-full bg-[#F4F4F5]">
                <div
                  className="h-full rounded-full bg-[#1049EB] transition-all duration-300"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
              {batchHaltedReason ? (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
                  <span>{batchHaltedReason}</span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isRunning ? (
                <button
                  type="button"
                  onClick={runSequentialPipeline}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1049EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#0D3EC7]"
                >
                  <Sparkle size={15} weight="fill" />
                  <span>
                    {stats.done > 0
                      ? `Resume / Retry (${batchConfig.concurrency || 2}x Parallel)`
                      : `Start AI Scan (${batchConfig.concurrency || 2}x Parallel)`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {isPaused ? <Play size={14} weight="fill" /> : <Pause size={14} weight="fill" />}
                  <span>{isPaused ? 'Resume Queue' : 'Pause Queue'}</span>
                </button>
              )}

              {stats.ready > 0 ? (
                <button
                  type="button"
                  disabled={isPublishingAll}
                  onClick={handlePublishAllReady}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
                >
                  {isPublishingAll ? (
                    <SpinnerGap size={15} className="animate-spin" />
                  ) : (
                    <CheckCircle size={15} weight="fill" className="text-[#FEB719]" />
                  )}
                  <span>Publish All Ready ({stats.ready})</span>
                </button>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* Product Pair Queue & Inline Review List */}
      {items.length > 0 ? (
        <section className="space-y-3">
          {items.map((item, idx) => {
            const catObj = categories.find((c) => c.id === item.category)
            const uniqueSubs = Array.from(
              new Map(
                (catObj?.subcategories || []).map((s) => [s.label.trim().toLowerCase(), s]),
              ).values(),
            )
            const catMarkup = catObj?.defaultMarkupPercent ?? 20

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                  {/* Left: Paired Photos */}
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="w-6 text-xs font-bold tabular-nums text-slate-400">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {item.previews.map((src, pIdx) => (
                        <div
                          key={`${item.id}-img-${pIdx}`}
                          className="relative h-16 w-16 overflow-hidden rounded-xl border border-slate-200 bg-[#F4F4F5]"
                        >
                          <img
                            src={src}
                            alt={`Product ${idx + 1} photo ${pIdx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          {pIdx === 0 ? (
                            <span className="absolute bottom-0.5 left-0.5 rounded bg-slate-950/80 px-1 py-0.2 text-[9px] font-bold text-white">
                              Main
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    {item.files.length >= 2 && item.status !== 'published' ? (
                      <button
                        type="button"
                        onClick={() => swapItemImages(item.id)}
                        title="Swap main & second photo"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-slate-950 hover:text-slate-950"
                      >
                        <ArrowsLeftRight size={14} />
                      </button>
                    ) : null}
                  </div>

                  {/* Center: Status or Editable Metadata */}
                  <div className="min-w-0 flex-1">
                    {item.status === 'queued' ? (
                      <div className="flex h-full items-center gap-2 py-2 text-xs text-slate-500">
                        <span className="h-2 w-2 rounded-full bg-slate-300" />
                        <span>
                          Queued ({item.files.length} photo{item.files.length > 1 ? 's' : ''}) —
                          waiting for sequential Gemini AI scan.
                        </span>
                      </div>
                    ) : item.status === 'processing' ? (
                      <div className="flex items-center gap-2.5 py-2 text-xs font-semibold text-[#1049EB]">
                        <SpinnerGap size={16} className="animate-spin" />
                        <span>
                          Uploading to Cloudflare R2 &amp; generating title, category, subcategory
                          &amp; copy...
                        </span>
                      </div>
                    ) : item.status === 'error' ? (
                      <div className="flex flex-wrap items-center gap-3 py-2 text-xs text-rose-600">
                        <WarningCircle size={16} weight="fill" />
                        <span>{item.errorMessage || 'Scan failed'}</span>
                        <button
                          type="button"
                          onClick={() => processOneItem(item)}
                          className="font-semibold text-[#1049EB] hover:underline"
                        >
                          Retry now
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Product Title
                          </label>
                          <input
                            type="text"
                            disabled={item.status === 'published'}
                            value={item.name}
                            onChange={(e) => updateItemField(item.id, { name: e.target.value })}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-950 focus:border-[#1049EB] focus:outline-none disabled:bg-slate-50"
                          />
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span>Brand: {item.brand}</span>
                            {item.supplierName ? <span>· Supplier: {item.supplierName}</span> : null}
                            {item.badge ? <span>· Badge: {item.badge}</span> : null}
                            {item.usedKeyLabel ? (
                              <span className="text-slate-400">· {item.usedKeyLabel}</span>
                            ) : null}
                          </div>
                        </div>

                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Category &amp; Subcategory
                          </label>
                          <select
                            disabled={item.status === 'published'}
                            value={item.category}
                            onChange={(e) => {
                              const nextCatId = e.target.value as CategoryId
                              const nextCat = categories.find((c) => c.id === nextCatId)
                              const nextMarkup = nextCat?.defaultMarkupPercent ?? 20
                              updateItemField(item.id, {
                                category: nextCatId,
                                subCategory: '',
                                finalPrice:
                                  item.basePrice > 0
                                    ? Math.round(item.basePrice * (1 + nextMarkup / 100))
                                    : item.finalPrice,
                              })
                            }}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-900 focus:border-[#1049EB] focus:outline-none disabled:bg-slate-50"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>

                          <select
                            disabled={item.status === 'published'}
                            value={item.subCategory}
                            onChange={(e) =>
                              updateItemField(item.id, { subCategory: e.target.value })
                            }
                            className="mt-1.5 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 focus:border-[#1049EB] focus:outline-none disabled:bg-slate-50"
                          >
                            <option value="">Select Subcategory</option>
                            {uniqueSubs.map((s) => (
                              <option key={s.id} value={s.label}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-4">
                          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Base Cost (₦) → Retail (+{catMarkup}%)
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              step={500}
                              disabled={item.status === 'published'}
                              placeholder="Base ₦"
                              value={item.basePrice || ''}
                              onChange={(e) => {
                                const nextBase = Math.max(0, Number(e.target.value))
                                updateItemField(item.id, {
                                  basePrice: nextBase,
                                  finalPrice:
                                    nextBase > 0
                                      ? Math.round(nextBase * (1 + catMarkup / 100))
                                      : 0,
                                })
                              }}
                              className="h-9 w-1/2 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold tabular-nums text-slate-950 focus:border-[#1049EB] focus:outline-none disabled:bg-slate-50"
                            />
                            <input
                              type="number"
                              min={0}
                              step={500}
                              disabled={item.status === 'published'}
                              placeholder="Retail ₦"
                              value={item.finalPrice || ''}
                              onChange={(e) =>
                                updateItemField(item.id, {
                                  finalPrice: Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="h-9 w-1/2 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold tabular-nums text-slate-950 focus:border-[#1049EB] focus:outline-none disabled:bg-slate-50"
                            />
                          </div>
                          {item.finalPrice > 0 ? (
                            <p className="mt-1 text-[11px] font-semibold tabular-nums text-slate-500">
                              Storefront: {formatNaira(item.finalPrice)}
                            </p>
                          ) : (
                            <p className="mt-1 text-[11px] font-medium text-amber-600">
                              Enter cost to publish
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Action */}
                  <div className="flex shrink-0 items-center gap-2 lg:pt-4">
                    {item.status === 'published' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                        <CheckCircle size={16} weight="fill" />
                        <span>Published</span>
                      </span>
                    ) : item.status === 'ready' ? (
                      <button
                        type="button"
                        onClick={() => publishSingleItem(item)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1049EB] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0D3EC7]"
                      >
                        <span>Publish</span>
                      </button>
                    ) : item.status === 'publishing' ? (
                      <SpinnerGap size={16} className="animate-spin text-[#1049EB]" />
                    ) : null}

                    {item.status !== 'processing' && item.status !== 'publishing' ? (
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        title="Remove from queue"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-300 hover:text-rose-600"
                      >
                        <Trash size={14} />
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            )
          })}
        </section>
      ) : null}
    </div>
  )
}
