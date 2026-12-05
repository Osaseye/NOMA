import { Check, Copy, Sparkle } from '@phosphor-icons/react'
import { useState } from 'react'
import { toast } from 'sonner'
import { OPEN_SPIN_WHEEL_EVENT } from '../../constants/wheelPrizes'
import { useAdminStore } from '../../store/adminStore'
import { formatNaira } from '../../utils/pricing'

export function HeroPromoStrip() {
  const promoCodes = useAdminStore((s) => s.settings.promoCodes)
  const [copied, setCopied] = useState(false)

  const featuredPromo =
    (promoCodes || []).find((p) => p.active) || {
      code: 'NOMA10',
      label: '10% Off Orders ₦20,000+',
      type: 'percent' as const,
      value: 10,
      minOrderAmount: 20000,
      active: true,
    }

  const offerSummary =
    featuredPromo.type === 'free-shipping'
      ? `Free Delivery${featuredPromo.minOrderAmount > 0 ? ` on orders ${formatNaira(featuredPromo.minOrderAmount)}+` : ''}`
      : featuredPromo.type === 'percent'
        ? `${featuredPromo.value}% Off${featuredPromo.minOrderAmount > 0 ? ` orders ${formatNaira(featuredPromo.minOrderAmount)}+` : ' any order'}`
        : `${formatNaira(featuredPromo.value)} Off${featuredPromo.minOrderAmount > 0 ? ` orders ${formatNaira(featuredPromo.minOrderAmount)}+` : ''}`

  const handleCopyAndApply = () => {
    try {
      localStorage.setItem('noma_saved_promo', featuredPromo.code.toUpperCase())
      navigator.clipboard?.writeText(featuredPromo.code.toUpperCase())
    } catch {
      // Ignore storage/clipboard errors
    }
    setCopied(true)
    toast.success(`Code ${featuredPromo.code.toUpperCase()} copied & auto-applied for Checkout!`)
    window.setTimeout(() => setCopied(false), 2400)
  }

  return (
    <div className="mx-auto mt-3 w-full max-w-[1600px] px-3 sm:px-5 lg:px-6">
      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] px-4 py-3 sm:flex-row sm:items-center sm:px-5">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white p-0.5">
            <img
              src="/images/promo-banner-gift.jpg"
              alt="Shop Noma promo offer"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#1049EB]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#1049EB]">
                Promo Offer
              </span>
              <span className="text-xs font-bold text-slate-950 sm:text-sm">
                {offerSummary}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Use code{' '}
              <strong className="font-mono font-bold text-slate-900">
                {featuredPromo.code.toUpperCase()}
              </strong>{' '}
              at checkout — or spin the wheel for a surprise reward.
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={handleCopyAndApply}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-slate-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 sm:flex-initial"
          >
            {copied ? (
              <>
                <Check size={13} weight="bold" className="text-[#FEB719]" />
                <span>Applied!</span>
              </>
            ) : (
              <>
                <Copy size={13} weight="bold" />
                <span>Copy {featuredPromo.code.toUpperCase()}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent(OPEN_SPIN_WHEEL_EVENT))}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#1049EB]/25 bg-white px-4 text-xs font-bold text-[#1049EB] transition-colors hover:border-[#1049EB] hover:bg-[#1049EB] hover:text-white sm:flex-initial"
          >
            <Sparkle size={14} weight="fill" className="text-[#FEB719]" />
            <span>Spin &amp; Win</span>
          </button>
        </div>
      </div>
    </div>
  )
}
