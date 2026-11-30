import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowSquareOut,
  Camera,
  CheckCircle,
  Copy,
  Package,
  Plus,
  ShoppingBag,
  SignOut,
  Sparkle,
  SpinnerGap,
  SquaresFour,
  Storefront,
  Trash,
  WhatsappLogo,
} from '@phosphor-icons/react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { toast } from 'sonner'
import { brand } from '../../constants/brand'
import { BrandMotifTopAccent } from '../../features/brand-stores/BrandMotifAccent'
import { getBrandInitials } from '../../features/brand-stores/brandThemeUtils'
import { auth, db } from '../../lib/firebase'
import { runGeminiProductStudio } from '../../services/ai/geminiProductStudio'
import { storageService } from '../../services/firebase/storageService'
import { useAdminStore } from '../../store/adminStore'
import { useBrandStoreStore } from '../../store/brandStoreStore'
import { useProductStore } from '../../store/productStore'
import type { CategoryId, Order, Product } from '../../types/commerce'
import { formatNaira } from '../../utils/pricing'

type VendorTab = 'overview' | 'products' | 'orders' | 'storefront'

export const VendorPortalPage: React.FC = () => {
  const { stores } = useBrandStoreStore()
  const { products, categories, addProduct, updateProduct, deleteProduct } = useProductStore()
  const { settings } = useAdminStore()

  const [authUser, setAuthUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [emailInput, setEmailInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [authBusy, setAuthBusy] = useState(false)

  const [activeTab, setActiveTab] = useState<VendorTab>('overview')
  const [allOrders, setAllOrders] = useState<Order[]>([])

  // Add/Edit product form state
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [prodName, setProdName] = useState('')
  const [prodCategory, setProdCategory] = useState<CategoryId>(
    (categories[0]?.id as CategoryId) || 'shoes-footwear',
  )
  const [prodSubCategory, setProdSubCategory] = useState('')
  const [prodPrice, setProdPrice] = useState<number>(0)
  const [prodStock, setProdStock] = useState<number>(10)
  const [prodDesc, setProdDesc] = useState('')
  const [prodFeatures, setProdFeatures] = useState<string[]>([])
  const [prodImages, setProdImages] = useState<string[]>([])
  const [aiScanning, setAiScanning] = useState(false)
  const [savingProduct, setSavingProduct] = useState(false)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u)
      setAuthLoading(false)
    })
    return () => unsub()
  }, [])

  // Match signed-in user email to an approved BrandStore
  const vendorStore = useMemo(() => {
    const userEmail = authUser?.email?.trim().toLowerCase()
    if (!userEmail) return null
    return (
      stores.find((s) => s.ownerEmail && s.ownerEmail.trim().toLowerCase() === userEmail) || null
    )
  }, [authUser?.email, stores])

  // Subscribe to orders scoped strictly to this vendor's ownerEmail
  useEffect(() => {
    const email = authUser?.email?.trim().toLowerCase()
    if (!vendorStore || !email) return
    const q = query(collection(db, 'orders'), where('vendorEmails', 'array-contains', email))
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Order[] = snap.docs
          .map((d) => {
            const data = d.data()
            return {
              id: d.id,
              customer: String(data.customer || ''),
              phone: String(data.phone || ''),
              status: data.status || 'placed',
              total: Number(data.total) || 0,
              deliveryFee: Number(data.deliveryFee) || 0,
              deliveryArea: String(data.deliveryArea || data.state || 'Nigeria'),
              baseAmountOwed: Number(data.baseAmountOwed) || 0,
              markupEarned: Number(data.markupEarned) || 0,
              paymentRef: String(data.paymentRef || ''),
              items: Array.isArray(data.items) ? data.items : [],
              createdAt: typeof data.createdAt === 'string' ? data.createdAt : '',
            }
          })
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setAllOrders(list)
      },
      (err) => {
        console.warn('Vendor orders subscription notice:', err?.message || err)
      },
    )
    return () => unsub()
  }, [vendorStore, authUser])

  const vendorProducts = useMemo(() => {
    if (!vendorStore) return []
    const featuredIds = new Set(vendorStore.featuredProductIds || [])
    const brandLower = vendorStore.name.trim().toLowerCase()
    return products.filter(
      (p) =>
        p.brandStoreSlug?.toLowerCase() === vendorStore.slug.toLowerCase() ||
        featuredIds.has(p.id) ||
        (vendorStore.supplierId && p.supplierId === vendorStore.supplierId) ||
        (p.brand && p.brand.trim().toLowerCase() === brandLower),
    )
  }, [products, vendorStore])

  const vendorProductIdSet = useMemo(
    () => new Set(vendorProducts.map((p) => p.id)),
    [vendorProducts],
  )

  const vendorOrders = useMemo(() => {
    if (!vendorStore || vendorProductIdSet.size === 0) return []
    return allOrders
      .map((order) => {
        const matchingItems = (order.items || []).filter((item) =>
          vendorProductIdSet.has(item.productId),
        )
        if (matchingItems.length === 0) return null
        const brandSubtotal = matchingItems.reduce(
          (sum, it) => sum + it.unitPrice * it.quantity,
          0,
        )
        return { order, matchingItems, brandSubtotal }
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
  }, [allOrders, vendorStore, vendorProductIdSet])

  const totalGrossSales = useMemo(
    () =>
      vendorOrders
        .filter((e) => e.order.status !== 'cancelled')
        .reduce((sum, e) => sum + e.brandSubtotal, 0),
    [vendorOrders],
  )

  const pendingToPack = useMemo(
    () =>
      vendorOrders.filter(
        (e) => e.order.status === 'placed' || e.order.status === 'processing',
      ).length,
    [vendorOrders],
  )

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailInput.trim() || !passwordInput) return
    setAuthBusy(true)
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput)
        toast.success('Signed into Vendor Portal')
      } else {
        await createUserWithEmailAndPassword(auth, emailInput.trim(), passwordInput)
        toast.success('Vendor account created & signed in')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed'
      toast.error(msg.replace('Firebase: ', ''))
    } finally {
      setAuthBusy(false)
    }
  }

  const openNewProduct = () => {
    setEditingProduct(null)
    setProdName('')
    setProdCategory((categories[0]?.id as CategoryId) || 'shoes-footwear')
    setProdSubCategory('')
    setProdPrice(0)
    setProdStock(10)
    setProdDesc('')
    setProdFeatures([])
    setProdImages([])
    setEditorOpen(true)
  }

  const openEditProduct = (p: Product) => {
    setEditingProduct(p)
    setProdName(p.name)
    setProdCategory(p.category)
    setProdSubCategory(p.subCategory || '')
    setProdPrice(p.finalPrice)
    setProdStock(p.stockQty)
    setProdDesc(p.description || '')
    setProdFeatures(p.keyFeatures || p.specs || [])
    setProdImages(p.images && p.images.length > 0 ? p.images : p.image ? [p.image] : [])
    setEditorOpen(true)
  }

  const handleVendorPhotoUploadAndScan = async (filesList: FileList | null) => {
    if (!filesList || filesList.length === 0) return
    const files = Array.from(filesList).filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) return

    setAiScanning(true)
    const tid = toast.loading(`Uploading ${files.length} photo(s) & scanning with Gemini AI...`)
    try {
      const [uploadedUrls, ai] = await Promise.all([
        Promise.all(files.map((f) => storageService.uploadImage(f, 'products'))),
        runGeminiProductStudio({
          file: files[0],
          categories,
          apiKey: settings.geminiApiKey,
          extraApiKeys: settings.geminiApiKeys || [],
        }),
      ])
      setProdImages((prev) => [...uploadedUrls, ...prev])
      if (!prodName && ai.name) setProdName(ai.name)
      if (ai.category) setProdCategory(ai.category as CategoryId)
      if (ai.subCategory) setProdSubCategory(ai.subCategory)
      if (!prodDesc && ai.description) setProdDesc(ai.description)
      if (ai.keyFeatures.length > 0) setProdFeatures(ai.keyFeatures)
      toast.success('Photos uploaded & details auto-filled!', { id: tid })
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Upload/scan failed', { id: tid })
    } finally {
      setAiScanning(false)
    }
  }

  const handleSaveVendorProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!vendorStore) return
    if (!prodName.trim() || prodPrice <= 0 || prodImages.length === 0) {
      toast.error('Add at least 1 photo, a title, and a valid selling price (₦).')
      return
    }
    setSavingProduct(true)
    try {
      const payload = {
        name: prodName.trim(),
        brand: vendorStore.name,
        brandStoreSlug: vendorStore.slug,
        supplierId: vendorStore.supplierId || '',
        supplierName: vendorStore.name,
        category: prodCategory,
        subCategory: prodSubCategory,
        basePrice: Math.round(prodPrice * 0.85),
        finalPrice: Number(prodPrice),
        compareAtPrice: 0,
        stockQty: Number(prodStock) || 0,
        badge: 'New Arrival',
        image: prodImages[0],
        images: prodImages,
        description: prodDesc.trim(),
        specs: prodFeatures,
        keyFeatures: prodFeatures,
        whatsInTheBox: [`1 x ${prodName.trim()}`],
        sizes: editingProduct?.sizes || [],
      }

      if (editingProduct) {
        await updateProduct(editingProduct.id, payload)
        toast.success(`Updated "${prodName.trim()}" live on your storefront!`)
      } else {
        const slugBase = prodName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
        await addProduct({
          ...payload,
          slug: `${slugBase}-${Date.now().toString(36).slice(-4)}`,
          rating: 0,
          reviewsCount: 0,
        })
        toast.success(`Published "${prodName.trim()}" live on /store/${vendorStore.slug}!`)
      }
      setEditorOpen(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Could not save product.')
    } finally {
      setSavingProduct(false)
    }
  }

  const selectedCatObj = categories.find((c) => c.id === prodCategory)
  const uniqueSubs = Array.from(
    new Map(
      (selectedCatObj?.subcategories || []).map((s) => [s.label.trim().toLowerCase(), s]),
    ).values(),
  )

  const whatsappDigits = settings.whatsappNumber?.replace(/\D/g, '')
  const nomaWaUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : brand.whatsapp

  if (authLoading) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-white">
        <SpinnerGap size={24} className="animate-spin text-[#1049EB]" />
      </div>
    )
  }

  // 1. Vendor Login / First-Time Password Setup Screen
  if (!authUser) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-white px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 sm:p-9">
          <div className="flex items-center gap-2.5">
            <img src="/logo.PNG" alt="Shop Noma" className="h-7 w-auto object-contain" />
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#1049EB]">
              Vendor Portal
            </span>
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-950">
            {authMode === 'login' ? 'Sign in to your brand portal' : 'Activate your vendor login'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            {authMode === 'login'
              ? 'Manage your products, set prices, and track customer orders in real time.'
              : 'Use the exact email approved for your Shop Noma Brand Storefront to set your password.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Approved Brand Email
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="brand@example.com"
                className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#1049EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#1049EB] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#1049EB] text-sm font-semibold text-white transition-colors hover:bg-[#0D3EC7] disabled:opacity-60"
            >
              {authBusy
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Sign In to Vendor Portal'
                  : 'Create Password & Enter Portal'}
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            {authMode === 'login' ? (
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className="font-semibold text-[#1049EB] hover:underline"
              >
                First time here? Activate your approved email
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className="font-semibold text-[#1049EB] hover:underline"
              >
                Already activated? Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // 2. Signed-in user has no linked Brand Storefront yet
  if (!vendorStore) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center bg-white px-4 py-12 text-center">
        <Storefront size={36} className="text-slate-300" />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950">
          No Brand Storefront Linked Yet
        </h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          Signed in as <strong className="text-slate-950">{authUser.email}</strong>, which is not
          yet linked to an active Shop Noma Brand Storefront.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/sell"
            className="inline-flex h-10 items-center rounded-full bg-[#1049EB] px-5 text-xs font-semibold text-white hover:bg-[#0D3EC7]"
          >
            Apply as a Brand Partner
          </Link>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 px-5 text-xs font-semibold text-slate-700 hover:border-slate-950"
          >
            <SignOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    )
  }

  // 3. Authenticated Vendor Portal Workspace
  return (
    <div className="min-h-screen bg-white text-slate-950">
      <BrandMotifTopAccent store={vendorStore} />

      {/* Portal Top Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {vendorStore.logoUrl ? (
              <img
                src={vendorStore.logoUrl}
                alt={vendorStore.name}
                className="h-10 w-10 rounded-xl border border-slate-200 object-contain p-1"
              />
            ) : (
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                style={{ backgroundColor: vendorStore.primaryColor }}
              >
                {getBrandInitials(vendorStore.name)}
              </div>
            )}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#1049EB]">
                Shop Noma Vendor Portal
              </p>
              <h1 className="text-base font-extrabold text-slate-950">{vendorStore.name}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/store/${vendorStore.slug}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 px-3.5 text-xs font-semibold text-slate-800 hover:border-slate-950"
            >
              <ArrowSquareOut size={14} />
              <span>View Storefront</span>
            </Link>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 hover:border-slate-950 hover:text-slate-950"
            >
              <SignOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex w-full max-w-[1440px] gap-2 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          {(
            [
              { id: 'overview', label: 'Overview', icon: SquaresFour },
              { id: 'products', label: `My Products (${vendorProducts.length})`, icon: Package },
              { id: 'orders', label: `Orders (${vendorOrders.length})`, icon: ShoppingBag },
              { id: 'storefront', label: 'My Storefront', icon: Storefront },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? 'bg-slate-950 text-white'
                  : 'bg-[#F4F4F5] text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon size={14} weight={activeTab === id ? 'fill' : 'regular'} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500">Active Products</p>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-950">
                  {vendorProducts.length}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500">Total Brand Orders</p>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-950">
                  {vendorOrders.length}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500">Pending to Pack</p>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1049EB]">
                  {pendingToPack}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500">Gross Brand Sales</p>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-950">
                  {formatNaira(totalGrossSales)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('products')
                  openNewProduct()
                }}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1049EB] px-6 text-xs font-semibold text-white hover:bg-[#0D3EC7]"
              >
                <Plus size={15} weight="bold" />
                <span>Upload New Product</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/store/${vendorStore.slug}`
                  void navigator.clipboard.writeText(url)
                  toast.success(`Copied ${url}`)
                }}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 px-5 text-xs font-semibold text-slate-800 hover:border-slate-950"
              >
                <Copy size={15} />
                <span>Copy Storefront Link for IG Bio</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-950">My Products</h2>
                <p className="text-xs text-slate-500">
                  Upload photos, let Gemini AI draft clean descriptions, and set your selling prices.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewProduct}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1049EB] px-5 text-xs font-semibold text-white hover:bg-[#0D3EC7]"
              >
                <Plus size={15} weight="bold" />
                <span>Add Product</span>
              </button>
            </div>

            {editorOpen ? (
              <form
                onSubmit={handleSaveVendorProduct}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-950">
                    {editingProduct ? `Edit: ${editingProduct.name}` : 'Upload New Product'}
                  </h3>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                    {aiScanning ? (
                      <SpinnerGap size={14} className="animate-spin" />
                    ) : (
                      <Sparkle size={14} weight="fill" className="text-[#FEB719]" />
                    )}
                    <span>{aiScanning ? 'Scanning...' : 'Upload Photo(s) & AI Auto-Fill'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => void handleVendorPhotoUploadAndScan(e.target.files)}
                      className="hidden"
                    />
                  </label>
                </div>

                {prodImages.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {prodImages.map((src, idx) => (
                      <img
                        key={idx}
                        src={src}
                        alt={`Product ${idx + 1}`}
                        className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Camera size={16} />
                    <span>Upload 1–3 photos above to populate your product gallery automatically.</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Product Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-[#1049EB] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Selling Price (₦) *
                      </label>
                      <input
                        type="number"
                        required
                        min={500}
                        value={prodPrice || ''}
                        onChange={(e) => setProdPrice(Math.max(0, Number(e.target.value)))}
                        placeholder="e.g. 45000"
                        className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-bold tabular-nums focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Stock Qty
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={prodStock}
                        onChange={(e) => setProdStock(Math.max(0, Number(e.target.value)))}
                        className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-bold tabular-nums focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Category
                    </label>
                    <select
                      value={prodCategory}
                      onChange={(e) => {
                        setProdCategory(e.target.value as CategoryId)
                        setProdSubCategory('')
                      }}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Subcategory
                    </label>
                    <select
                      value={prodSubCategory}
                      onChange={(e) => setProdSubCategory(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                    >
                      <option value="">Select Subcategory</option>
                      {uniqueSubs.map((s) => (
                        <option key={s.id} value={s.label}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:border-[#1049EB] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="h-10 rounded-full border border-slate-200 px-5 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1049EB] px-6 text-xs font-semibold text-white hover:bg-[#0D3EC7] disabled:opacity-60"
                  >
                    <CheckCircle size={15} weight="bold" />
                    <span>{savingProduct ? 'Publishing...' : 'Save Product'}</span>
                  </button>
                </div>
              </form>
            ) : null}

            {vendorProducts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
                No products uploaded yet. Click &ldquo;Add Product&rdquo; above to list your first
                piece.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200">
                {vendorProducts.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="h-12 w-12 rounded-xl bg-[#F4F4F5] object-contain p-1"
                      />
                      <div>
                        <p className="text-sm font-bold text-slate-950">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {formatNaira(p.finalPrice)} · Stock: {p.stockQty}
                          {p.subCategory ? ` · ${p.subCategory}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="h-8 rounded-full border border-slate-200 px-3.5 text-xs font-semibold text-slate-800 hover:border-slate-950"
                      >
                        Edit / Price
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Delete "${p.name}"?`)) return
                          await deleteProduct(p.id)
                          toast.success(`Deleted "${p.name}"`)
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-400 hover:border-rose-300 hover:text-rose-600"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* ORDERS TAB */}
        {activeTab === 'orders' ? (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-950">Brand Orders</h2>
            {vendorOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
                No customer orders for {vendorStore.name} yet. Share your storefront link on
                Instagram &amp; WhatsApp to start receiving orders!
              </div>
            ) : (
              vendorOrders.map(({ order, matchingItems, brandSubtotal }) => (
                <div key={order.id} className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-slate-950">Order {order.id}</span>
                      <span className="rounded-full bg-[#F4F4F5] px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-800">
                        {order.status}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold tabular-nums text-slate-950">
                      {formatNaira(brandSubtotal)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Destination: {order.deliveryArea} · Customer: {order.customer}
                  </p>
                  <ul className="mt-3 space-y-1 text-xs text-slate-700">
                    {matchingItems.map((it, idx) => (
                      <li key={idx}>
                        {it.name} {it.size ? `(Size ${it.size})` : ''} × {it.quantity} —{' '}
                        <strong>{formatNaira(it.unitPrice * it.quantity)}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        ) : null}

        {/* STOREFRONT TAB */}
        {activeTab === 'storefront' ? (
          <div className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-extrabold text-slate-950">Your Online Storefront</h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Share your dedicated Shop Noma storefront link anywhere — Instagram bio, TikTok, or
              WhatsApp status.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F4F4F5] px-4 py-3 text-xs">
              <span className="font-mono font-bold text-slate-950">
                {window.location.origin}/store/{vendorStore.slug}
              </span>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/store/${vendorStore.slug}`
                  void navigator.clipboard.writeText(url)
                  toast.success('Copied storefront link!')
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#1049EB] hover:underline"
              >
                <Copy size={14} />
                <span>Copy</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={`/store/${vendorStore.slug}`}
                target="_blank"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <ArrowSquareOut size={15} />
                <span>Open Live Storefront</span>
              </Link>
              <a
                href={`${nomaWaUrl}?text=${encodeURIComponent(
                  `Hi Shop Noma! I'd like to request a creative update to my storefront (/store/${vendorStore.slug}).`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-200 px-5 text-xs font-semibold text-slate-800 hover:border-slate-950"
              >
                <WhatsappLogo size={16} weight="fill" className="text-emerald-600" />
                <span>Request Design Tweak on WhatsApp</span>
              </a>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  )
}
