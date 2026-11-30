import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowsLeftRight,
  Bank,
  Camera,
  CheckCircle,
  MagnifyingGlass,
  Package,
  ShieldCheck,
  SpinnerGap,
  Truck,
  X,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { brand } from '../../constants/brand'
import { emailService } from '../../services/email/emailService'
import { orderService } from '../../services/firebase/orderService'
import { refundService } from '../../services/firebase/refundService'
import { useAdminStore } from '../../store/adminStore'
import { useProductStore } from '../../store/productStore'
import type { Order, RefundResolution } from '../../types/commerce'
import { compressImageFile } from '../../utils/imageCompressor'
import { formatNaira } from '../../utils/pricing'

const RESOLUTION_OPTIONS: Array<{
  value: RefundResolution
  label: string
  hint: string
  icon: typeof ArrowsLeftRight
}> = [
  {
    value: 'size_exchange',
    label: 'Size Exchange',
    hint: 'Fastest for heels, loafers & fashion',
    icon: ArrowsLeftRight,
  },
  {
    value: 'bank_refund',
    label: 'Bank Refund',
    hint: 'Direct transfer to your Nigerian bank',
    icon: Bank,
  },
  {
    value: 'replacement',
    label: 'Item Replacement',
    hint: 'Free swap for damaged or wrong items',
    icon: Package,
  },
]

const RETURN_REASONS = [
  { value: 'Wrong size or fit', freePickup: false },
  { value: 'Damaged or defective on arrival', freePickup: true },
  { value: 'Wrong item or color delivered', freePickup: true },
  { value: 'Changed mind (unused, original packaging)', freePickup: false },
]

export const ReturnsRefundsPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const initialOrderId = searchParams.get('orderId')?.trim() || ''
  const storeOrders = useProductStore((s) => s.orders)
  const { settings } = useAdminStore()

  const [orderLookupInput, setOrderLookupInput] = useState(initialOrderId)
  const [lookingUp, setLookingUp] = useState(false)
  const [verifiedOrder, setVerifiedOrder] = useState<Order | null>(null)
  const [lookupError, setLookupError] = useState('')

  // Form fields
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [resolution, setResolution] = useState<RefundResolution>('size_exchange')
  const [reason, setReason] = useState(RETURN_REASONS[0].value)
  const [requestedSize, setRequestedSize] = useState('')
  const [details, setDetails] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [proofImages, setProofImages] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [submittedRef, setSubmittedRef] = useState<{
    orderId: string
    resolutionLabel: string
    freePickup: boolean
  } | null>(null)

  const selectedReasonObj =
    RETURN_REASONS.find((r) => r.value === reason) || RETURN_REASONS[0]
  const freePickupEligible = selectedReasonObj.freePickup

  const whatsappDigits = settings.whatsappNumber?.replace(/\D/g, '')
  const whatsappBaseUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : brand.whatsapp

  const performLookup = async (rawId: string) => {
    const clean = rawId.trim()
    if (!clean) {
      setLookupError('Enter your Order ID (e.g. NMA-123456).')
      return
    }
    setLookingUp(true)
    setLookupError('')
    try {
      const targetUpper = clean.toUpperCase()
      let found: Order | null =
        storeOrders.find(
          (o) =>
            o.id.toUpperCase() === targetUpper ||
            (o.paymentRef && o.paymentRef.toUpperCase() === targetUpper),
        ) || null

      if (!found) {
        found = await orderService.getOrderById(clean)
        if (!found && clean !== targetUpper) {
          found = await orderService.getOrderById(targetUpper)
        }
      }

      if (!found) {
        setVerifiedOrder(null)
        setLookupError(
          `We couldn't find order "${clean}". Check your confirmation email for the exact Order ID.`,
        )
        return
      }

      setVerifiedOrder(found)
      setCustomerName(found.customer || '')
      setCustomerEmail(found.email || '')
      setCustomerPhone(found.phone || '')
    } catch {
      setLookupError('Could not look up that order right now. Please try again.')
    } finally {
      setLookingUp(false)
    }
  }

  useEffect(() => {
    if (!initialOrderId) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (!cancelled) {
        void performLookup(initialOrderId)
      }
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrderId])

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'))
    e.target.value = ''
    if (files.length === 0) return

    const remainingSlots = Math.max(0, 3 - proofImages.length)
    const slice = files.slice(0, remainingSlots)
    try {
      const compressed = await Promise.all(slice.map((f) => compressImageFile(f, 720, 0.72)))
      setProofImages((prev) => [...prev, ...compressed].slice(0, 3))
    } catch {
      toast.error('Could not process one of the selected images.')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!verifiedOrder) {
      toast.error('Please verify your Order ID first.')
      return
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error('Please confirm your name and phone number.')
      return
    }
    if (
      resolution === 'bank_refund' &&
      (!bankName.trim() || !accountNumber.trim() || !accountName.trim())
    ) {
      toast.error('Please enter your bank name, account number, and account name for your refund.')
      return
    }

    setSubmitting(true)
    try {
      const resObj =
        RESOLUTION_OPTIONS.find((r) => r.value === resolution) || RESOLUTION_OPTIONS[0]
      const itemSummary =
        verifiedOrder.items && verifiedOrder.items.length > 0
          ? verifiedOrder.items
              .map((i) => `${i.name}${i.size ? ` (Size ${i.size})` : ''} ×${i.quantity}`)
              .join(', ')
          : `Order ${verifiedOrder.id}`

      await refundService.submitRefundRequest({
        orderId: verifiedOrder.id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        itemSummary,
        orderTotal: verifiedOrder.total,
        resolution,
        reason,
        details: details.trim() || undefined,
        requestedSize: resolution === 'size_exchange' ? requestedSize.trim() || undefined : undefined,
        proofImages,
        bankName: resolution === 'bank_refund' ? bankName.trim() : undefined,
        accountNumber: resolution === 'bank_refund' ? accountNumber.trim() : undefined,
        accountName: resolution === 'bank_refund' ? accountName.trim() : undefined,
        freePickupEligible,
      })

      void emailService.sendRefundRequestSubmittedEmails(
        {
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          orderId: verifiedOrder.id,
          resolutionLabel: resObj.label,
          reason,
          amount: verifiedOrder.total,
          freePickupEligible,
        },
        {
          adminEmail: settings.supportEmail || brand.email,
          whatsappUrl: whatsappBaseUrl,
        },
      )

      setSubmittedRef({
        orderId: verifiedOrder.id,
        resolutionLabel: resObj.label,
        freePickup: freePickupEligible,
      })
      toast.success('Return / refund request submitted! Check your email for confirmation.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      console.error('Submit refund request error:', err)
      toast.error('Could not submit request right now. Please try again or message us on WhatsApp.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[80vh] overflow-x-clip bg-white text-slate-900">
      {/* Editorial Hero with Side-Peeking Illustration */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Mobile Top Illustration */}
            <div className="mx-auto max-w-[260px] lg:hidden">
              <img
                src="/images/returns-editorial-side.jpg"
                alt="Shop Noma Returns, Exchanges & Refunds"
                className="mx-auto max-h-52 w-auto object-contain"
              />
            </div>

            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1049EB]">
                <span className="h-2 w-2 rounded-full bg-[#FEB719]" />
                <span>Shop Noma Buyer Protection</span>
              </div>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                Easy Returns, Size Exchanges &amp; Refunds.
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Need a different shoe size, received a damaged item, or want a bank refund? Submit
                your request below and our team will resolve it quickly.
              </p>

              {/* 3 Clear Policy Pillars */}
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-5 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck size={18} weight="fill" className="mt-0.5 shrink-0 text-[#1049EB]" />
                  <div>
                    <p className="text-xs font-bold text-slate-950">7-Day Return Window</p>
                    <p className="text-[11px] text-slate-500">
                      Unused items in original packaging (48h for damaged items).
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Truck size={18} weight="fill" className="mt-0.5 shrink-0 text-[#1049EB]" />
                  <div>
                    <p className="text-xs font-bold text-slate-950">Free Pickup on Faults</p>
                    <p className="text-[11px] text-slate-500">
                      100% free pickup for damaged or wrong items delivered.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Bank size={18} weight="fill" className="mt-0.5 shrink-0 text-[#1049EB]" />
                  <div>
                    <p className="text-xs font-bold text-slate-950">Fast Bank Refunds</p>
                    <p className="text-[11px] text-slate-500">
                      Direct transfer within 1–3 business days after inspection.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Desktop Side-Peeking Illustration */}
            <div className="hidden lg:col-span-5 lg:block">
              <div className="relative -mr-6 xl:-mr-12">
                <img
                  src="/images/returns-editorial-side.jpg"
                  alt="Shop Noma Returns, Exchanges & Refunds"
                  className="ml-auto max-h-[340px] w-auto object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Lookup & Request Form */}
      <section className="mx-auto w-full max-w-[960px] px-4 py-10 sm:px-6 lg:py-14">
        {submittedRef ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <CheckCircle size={36} weight="fill" className="mx-auto text-[#1049EB]" />
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950">
              Request Submitted
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              We have logged your{' '}
              <strong className="text-slate-950">{submittedRef.resolutionLabel}</strong> request for
              order <strong className="text-slate-950">{submittedRef.orderId}</strong>.
              {submittedRef.freePickup
                ? ' You qualify for free courier pickup.'
                : ' Our team will confirm pickup or drop-off details on WhatsApp.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={`/orders/${encodeURIComponent(submittedRef.orderId)}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1049EB] px-6 text-xs font-semibold text-white hover:bg-[#0D3EC7]"
              >
                <span>Back to Order {submittedRef.orderId}</span>
                <ArrowRight size={14} weight="bold" />
              </Link>
              <Link
                to="/catalog"
                className="inline-flex h-11 items-center rounded-full border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-800 hover:border-slate-950"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Step 1: Verify Order ID */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Step 1 · Find Your Order
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter the Order ID from your confirmation email or orders page (e.g.{' '}
                <span className="font-semibold text-slate-700">NMA-482910</span>).
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void performLookup(orderLookupInput)
                }}
                className="mt-4 flex flex-col gap-2.5 sm:flex-row"
              >
                <div className="relative flex-1">
                  <MagnifyingGlass
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={orderLookupInput}
                    onChange={(e) => setOrderLookupInput(e.target.value)}
                    placeholder="Enter Order ID (e.g. NMA-123456)"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lookingUp}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-950 px-6 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                >
                  {lookingUp ? <SpinnerGap size={15} className="animate-spin" /> : null}
                  <span>{lookingUp ? 'Checking...' : 'Find Order'}</span>
                </button>
              </form>

              {lookupError ? (
                <p className="mt-3 text-xs font-medium text-rose-600">{lookupError}</p>
              ) : null}

              {verifiedOrder ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F4F4F5] px-4 py-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-950">Order {verifiedOrder.id}</span>
                    <span className="mx-2 text-slate-400">·</span>
                    <span className="capitalize text-slate-600">Status: {verifiedOrder.status}</span>
                    <span className="mx-2 text-slate-400">·</span>
                    <span className="font-semibold text-slate-900">
                      {formatNaira(verifiedOrder.total)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1049EB]">
                    <CheckCircle size={15} weight="fill" />
                    <span>Order Verified</span>
                  </span>
                </div>
              ) : null}
            </div>

            {/* Step 2: Return / Exchange / Refund Details */}
            {verifiedOrder ? (
              <form
                onSubmit={handleSubmit}
                className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
              >
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  Step 2 · Choose Your Resolution
                </h2>

                {/* Resolution Cards */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {RESOLUTION_OPTIONS.map((opt) => {
                    const Icon = opt.icon
                    const isSelected = resolution === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setResolution(opt.value)}
                        className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                          isSelected
                            ? 'border-[#1049EB] bg-white ring-1 ring-[#1049EB]'
                            : 'border-slate-200 bg-white hover:border-slate-400'
                        }`}
                      >
                        <Icon
                          size={20}
                          weight={isSelected ? 'fill' : 'regular'}
                          className={isSelected ? 'text-[#1049EB]' : 'text-slate-500'}
                        />
                        <span className="mt-2.5 text-sm font-bold text-slate-950">{opt.label}</span>
                        <span className="mt-0.5 text-[11px] text-slate-500">{opt.hint}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Reason */}
                <div>
                  <label
                    htmlFor="refund-reason"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Reason for Request *
                  </label>
                  <select
                    id="refund-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 focus:border-[#1049EB] focus:outline-none"
                  >
                    {RETURN_REASONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.value}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {freePickupEligible ? (
                      <span className="font-semibold text-[#1049EB]">
                        Free pickup applies — Shop Noma covers the return courier cost.
                      </span>
                    ) : (
                      <span>
                        Standard size exchange / return — customer covers rider fee or drops off at
                        our hub.
                      </span>
                    )}
                  </p>
                </div>

                {/* Conditional Size Exchange Input */}
                {resolution === 'size_exchange' ? (
                  <div>
                    <label
                      htmlFor="requested-size"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Preferred Replacement Size
                    </label>
                    <input
                      id="requested-size"
                      type="text"
                      value={requestedSize}
                      onChange={(e) => setRequestedSize(e.target.value)}
                      placeholder="e.g. EU 41 or UK 7"
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                    />
                  </div>
                ) : null}

                {/* Conditional Nigerian Bank Details for Refunds */}
                {resolution === 'bank_refund' ? (
                  <div className="space-y-3 border-t border-slate-200 pt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Refund Bank Account Details
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="Bank Name (e.g. GTBank, OPay)"
                        className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="10-Digit Account Number"
                        className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="Account Holder Name"
                        className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>
                  </div>
                ) : null}

                {/* Contact Confirmation */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 focus:border-[#1049EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      WhatsApp / Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 focus:border-[#1049EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 focus:border-[#1049EB] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Optional Photo Proof */}
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Photo Proof (Optional — up to 3 photos, recommended for damaged/wrong items)
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {proofImages.map((src, idx) => (
                      <div
                        key={`proof-${idx}`}
                        className="relative h-16 w-16 overflow-hidden rounded-xl border border-slate-200"
                      >
                        <img src={src} alt={`Proof ${idx + 1}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setProofImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove photo"
                          className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-950/80 text-white"
                        >
                          <X size={11} weight="bold" />
                        </button>
                      </div>
                    ))}
                    {proofImages.length < 3 ? (
                      <label className="inline-flex h-16 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:border-slate-950 hover:text-slate-950">
                        <Camera size={16} />
                        <span>Add Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                    ) : null}
                  </div>
                </div>

                {/* Extra Notes */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Additional Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Share any helpful details about the item or preferred pickup time..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1049EB] px-8 text-sm font-semibold text-white transition-colors hover:bg-[#0D3EC7] disabled:opacity-60"
                  >
                    <span>{submitting ? 'Submitting...' : 'Submit Return / Refund Request'}</span>
                    <ArrowRight size={16} weight="bold" />
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        )}
      </section>
    </div>
  )
}
