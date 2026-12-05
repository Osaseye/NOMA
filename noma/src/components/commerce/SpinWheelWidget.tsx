import { Link, useLocation } from 'react-router-dom'
import { NOMA_WHEEL_PRIZES, WHEEL_STORAGE_KEY } from '../../constants/wheelPrizes'

function readWonCode(): string | null {
  try {
    const raw = localStorage.getItem(WHEEL_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { code?: string }
    const found = NOMA_WHEEL_PRIZES.find((p) => !p.isSpinAgain && p.code === parsed?.code)
    return found ? found.code : null
  } catch {
    return null
  }
}

/**
 * Calm bottom-left floating pill linking directly to the dedicated `/spin` sub-page.
 * Hides itself when the shopper is already on `/spin` or `/checkout`.
 */
export function SpinWheelWidget() {
  const { pathname } = useLocation()
  if (pathname === '/spin' || pathname === '/checkout') return null

  const wonCode = readWonCode()

  return (
    <Link
      to="/spin"
      aria-label={wonCode ? `View your won promo code ${wonCode}` : 'Spin & Win a Shop Noma reward'}
      className="fixed bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-3.5 text-xs font-bold text-slate-900 shadow-lg transition-transform hover:scale-[1.03] hover:border-[#1049EB] sm:bottom-6 sm:left-5"
    >
      <img
        src="/images/promo-banner-gift.jpg"
        alt=""
        className="h-7 w-7 rounded-full border border-slate-100 bg-white object-contain"
      />
      <span>{wonCode ? `Code: ${wonCode}` : 'Spin & Win'}</span>
    </Link>
  )
}
