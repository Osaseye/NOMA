import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle,
  Clock,
  InstagramLogo,
  Sparkle,
  Storefront,
  WhatsappLogo,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { brand } from '../../constants/brand'
import { emailService } from '../../services/email/emailService'
import { vendorApplicationService } from '../../services/firebase/vendorApplicationService'
import { useAdminStore } from '../../store/adminStore'
import { useProductStore } from '../../store/productStore'
import type { VendorApplication } from '../../types/commerce'

const CATALOG_SIZE_OPTIONS: Array<{ value: VendorApplication['catalogSize']; label: string }> = [
  { value: '1-10', label: '1 – 10 items' },
  { value: '11-50', label: '11 – 50 items' },
  { value: '50+', label: '50+ items' },
]

const BUSINESS_TYPE_OPTIONS: Array<{ value: VendorApplication['businessType']; label: string }> = [
  { value: 'retail', label: 'Retail' },
  { value: 'wholesale', label: 'Wholesale / Bulk' },
  { value: 'both', label: 'Both Retail & Bulk' },
]

const AESTHETIC_OPTIONS = [
  'Minimalist',
  'Luxury',
  'Streetwear',
  'Everyday Essentials',
  'Vibrant',
]

function sanitizeHandle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36)
}

export const VendorOnboardingPage: React.FC = () => {
  const categories = useProductStore((state) => state.categories)
  const { settings } = useAdminStore()

  const categoryOptions = useMemo(() => {
    const labels = categories.map((c) => c.label).filter(Boolean)
    return [...new Set([...labels, 'Other'])]
  }, [categories])

  const [brandName, setBrandName] = useState('')
  const [contactName, setContactName] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [email, setEmail] = useState('')
  const [socialHandle, setSocialHandle] = useState('')
  const [location, setLocation] = useState('')
  const [primaryCategory, setPrimaryCategory] = useState('')
  const [catalogSize, setCatalogSize] = useState<VendorApplication['catalogSize']>('11-50')
  const [businessType, setBusinessType] = useState<VendorApplication['businessType']>('retail')
  const [brandPitch, setBrandPitch] = useState('')
  const [preferredHandle, setPreferredHandle] = useState('')
  const [brandAesthetic, setBrandAesthetic] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [submittedBrand, setSubmittedBrand] = useState<{
    brandName: string
    email: string
    handle: string
  } | null>(null)

  const handlePreview = sanitizeHandle(preferredHandle || brandName) || 'your-brand'

  const whatsappDigits = settings.whatsappNumber?.replace(/\D/g, '')
  const whatsappBaseUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : brand.whatsapp

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!brandName.trim() || !contactName.trim() || !whatsappNumber.trim() || !email.trim()) {
      toast.error('Please fill in your brand name, contact name, WhatsApp number, and email.')
      return
    }
    if (!primaryCategory) {
      toast.error('Please select your primary product category.')
      return
    }

    setSubmitting(true)
    try {
      const cleanHandle = sanitizeHandle(preferredHandle || brandName)
      const payload = {
        brandName: brandName.trim(),
        contactName: contactName.trim(),
        whatsappNumber: whatsappNumber.trim(),
        email: email.trim(),
        socialHandle: socialHandle.trim(),
        location: location.trim() || 'Lagos',
        primaryCategory,
        catalogSize,
        businessType,
        brandPitch: brandPitch.trim(),
        preferredHandle: cleanHandle,
        brandAesthetic: brandAesthetic || undefined,
      }

      await vendorApplicationService.submitApplication(payload)

      void emailService.sendVendorApplicationSubmittedEmails(payload, {
        adminEmail: settings.supportEmail || brand.email,
        whatsappUrl: whatsappBaseUrl,
      })

      setSubmittedBrand({
        brandName: payload.brandName,
        email: payload.email,
        handle: cleanHandle,
      })
      toast.success('Application received! Check your email for confirmation.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      console.error('Vendor application submit error:', err)
      toast.error('Could not submit your application right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[80vh] overflow-x-clip bg-white">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
        {submittedBrand ? (
          <div className="mx-auto max-w-2xl py-8 text-center sm:py-14">
            <div className="mx-auto mb-6 w-48 sm:w-56">
              <img
                src="/images/vendor-onboarding-side.jpg"
                alt="Shop Noma Brand Partner"
                className="mx-auto h-auto w-full object-contain"
              />
            </div>

            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#1049EB]">
              <CheckCircle size={16} weight="fill" />
              <span>Application Received</span>
            </div>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Sit tight, {submittedBrand.brandName}.
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              We have received your brand details and sent a confirmation to{' '}
              <span className="font-semibold text-slate-950">{submittedBrand.email}</span>. Our
              onboarding team reviews every brand within{' '}
              <span className="font-semibold text-slate-950">24–48 hours</span>.
            </p>

            <div className="mx-auto mt-8 max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-left">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                What happens next
              </p>
              <ol className="mt-4 space-y-3.5 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                    1
                  </span>
                  <span>
                    We review your Instagram/catalog and reserve your storefront link{' '}
                    <span className="font-semibold text-slate-950">
                      shopnoma.com.ng/store/{submittedBrand.handle}
                    </span>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                    2
                  </span>
                  <span>
                    Once approved, you&apos;ll get an approval email and a Noma specialist will
                    message you on WhatsApp to personalize your storefront page and list your first
                    batch of products.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                    3
                  </span>
                  <span>
                    No bank details or documents are needed yet — we handle everything cleanly once
                    you&apos;re approved.
                  </span>
                </li>
              </ol>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/catalog"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-slate-950 px-6 text-xs font-semibold text-white transition-colors hover:bg-slate-800 sm:text-sm"
              >
                <span>Explore Shop Noma</span>
                <ArrowRight size={15} weight="bold" />
              </Link>
              <Link
                to="/help"
                className="inline-flex h-11 items-center rounded-full border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-950 hover:text-slate-950 sm:text-sm"
              >
                Visit Help Center
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Mobile Compact Editorial Masthead Illustration */}
            <div className="lg:hidden">
              <div className="mx-auto max-w-xs overflow-hidden">
                <img
                  src="/images/vendor-onboarding-side.jpg"
                  alt="Nigerian brand founders preparing orders on Shop Noma"
                  className="mx-auto max-h-56 w-auto object-contain"
                />
              </div>
            </div>

            {/* Left 7 Columns: Clean Brand Application Form */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1049EB]">
                <span className="h-2 w-2 rounded-full bg-[#FEB719]" />
                <span>Sell on Shop Noma · IG &amp; Independent Brands</span>
              </div>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Bring your brand to Shop Noma.
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Tell us a bit about what you sell. Once approved, our team reaches out on WhatsApp
                to build your personalized storefront page — no website fees, no bank details needed
                today.
              </p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-8">
                {/* Section 1: Brand & Contact */}
                <section className="space-y-4 border-t border-slate-200 pt-6">
                  <div className="flex items-center gap-2">
                    <Storefront size={18} className="text-[#1049EB]" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                      1. Brand &amp; Contact Details
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="brandName"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Brand / Store Name *
                      </label>
                      <input
                        id="brandName"
                        type="text"
                        required
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        placeholder="e.g. Givana Lagos"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contactName"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Your Full Name *
                      </label>
                      <input
                        id="contactName"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="e.g. Tunde Adeyemi"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="whatsappNumber"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        WhatsApp Number *
                      </label>
                      <input
                        id="whatsappNumber"
                        type="tel"
                        required
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        placeholder="e.g. 0803 123 4567"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Email Address *
                      </label>
                      <input
                        id="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="brand@example.com"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="socialHandle"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Instagram / TikTok / Website *
                      </label>
                      <div className="relative">
                        <InstagramLogo
                          size={16}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="socialHandle"
                          type="text"
                          required
                          value={socialHandle}
                          onChange={(e) => setSocialHandle(e.target.value)}
                          placeholder="@yourbrand or link"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="location"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        City &amp; State *
                      </label>
                      <input
                        id="location"
                        type="text"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Lekki, Lagos"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* Section 2: What You Sell */}
                <section className="space-y-4 border-t border-slate-200 pt-6">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                    2. What You Sell
                  </h2>

                  <div>
                    <label
                      htmlFor="primaryCategory"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Primary Category *
                    </label>
                    <select
                      id="primaryCategory"
                      required
                      value={primaryCategory}
                      onChange={(e) => setPrimaryCategory(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 focus:border-[#1049EB] focus:outline-none"
                    >
                      <option value="">Select a category</option>
                      {categoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <span className="mb-2 block text-xs font-semibold text-slate-700">
                        Approximate Catalog Size
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {CATALOG_SIZE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setCatalogSize(opt.value)}
                            className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                              catalogSize === opt.value
                                ? 'bg-slate-950 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="mb-2 block text-xs font-semibold text-slate-700">
                        How Do You Sell?
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {BUSINESS_TYPE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setBusinessType(opt.value)}
                            className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                              businessType === opt.value
                                ? 'bg-slate-950 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="brandPitch"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Tell us briefly about your products *
                    </label>
                    <textarea
                      id="brandPitch"
                      required
                      rows={3}
                      value={brandPitch}
                      onChange={(e) => setBrandPitch(e.target.value)}
                      placeholder="What makes your brand unique? Mention price ranges, bestsellers, or materials."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                    />
                  </div>
                </section>

                {/* Section 3: Storefront Personalization Preferences (Optional) */}
                <section className="space-y-4 border-t border-slate-200 pt-6">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkle size={17} className="text-[#1049EB]" />
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                        3. Your Storefront Vibe
                      </h2>
                    </div>
                    <span className="text-xs text-slate-400">Optional · Finalized on WhatsApp</span>
                  </div>

                  <div>
                    <label
                      htmlFor="preferredHandle"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Preferred Storefront Link
                    </label>
                    <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#1049EB]">
                      <span className="shrink-0 border-r border-slate-200 bg-[#F4F4F5] px-3 py-2.5 text-xs font-medium text-slate-500">
                        shopnoma.com.ng/store/
                      </span>
                      <input
                        id="preferredHandle"
                        type="text"
                        value={preferredHandle}
                        onChange={(e) => setPreferredHandle(e.target.value)}
                        placeholder={handlePreview}
                        className="h-11 w-full bg-white px-3 text-sm text-slate-950 placeholder:text-slate-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="mb-2 block text-xs font-semibold text-slate-700">
                      Brand Aesthetic
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {AESTHETIC_OPTIONS.map((vibe) => (
                        <button
                          key={vibe}
                          type="button"
                          onClick={() =>
                            setBrandAesthetic((curr) => (curr === vibe ? '' : vibe))
                          }
                          className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                            brandAesthetic === vibe
                              ? 'bg-[#1049EB] text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          {vibe}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <div className="flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-500">
                    No fees to apply. Payout details are only collected after approval.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#1049EB] px-8 text-sm font-semibold text-white transition-colors hover:bg-[#0D3EC7] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{submitting ? 'Submitting...' : 'Submit Brand Application'}</span>
                    <ArrowRight size={16} weight="bold" />
                  </button>
                </div>
              </form>
            </div>

            {/* Right 5 Columns (Desktop): Side-Peeking Editorial Illustration + Process Timeline */}
            <aside className="hidden lg:sticky lg:top-28 lg:col-span-5 lg:block">
              <div className="relative -mr-6 xl:-mr-12">
                <img
                  src="/images/vendor-onboarding-side.jpg"
                  alt="Nigerian brand founders preparing orders on Shop Noma"
                  className="ml-auto w-full max-w-[460px] object-contain"
                />
              </div>

              <div className="mt-6 border-t border-slate-200 pt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  How onboarding works
                </p>
                <div className="mt-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <Clock size={18} className="mt-0.5 shrink-0 text-[#1049EB]" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        24–48 hour brand review
                      </p>
                      <p className="text-xs leading-relaxed text-slate-500">
                        We review every Instagram &amp; local brand to keep Shop Noma curated and
                        trusted.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <WhatsappLogo size={18} weight="fill" className="mt-0.5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Personalized via WhatsApp
                      </p>
                      <p className="text-xs leading-relaxed text-slate-500">
                        Once approved, our team messages you to craft your storefront banner, bio,
                        and product listings together.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
