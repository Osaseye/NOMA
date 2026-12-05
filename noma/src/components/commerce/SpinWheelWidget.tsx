import { Check, Copy, Sparkle, X } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  NOMA_WHEEL_PRIZES,
  OPEN_SPIN_WHEEL_EVENT,
  pickWeightedWheelIndex,
  WHEEL_STORAGE_KEY,
  type WheelPrize,
} from '../../constants/wheelPrizes'

function readSavedPrize(): WheelPrize | null {
  try {
    const raw = localStorage.getItem(WHEEL_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { code?: string }
    return NOMA_WHEEL_PRIZES.find((p) => p.code === parsed?.code) || null
  } catch {
    return null
  }
}

export function SpinWheelWidget() {
  const [open, setOpen] = useState(false)
  const [spinning, setSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [wonPrize, setWonPrize] = useState<WheelPrize | null>(() => readSavedPrize())
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const handleOpen = () => setOpen(true)
    window.addEventListener(OPEN_SPIN_WHEEL_EVENT, handleOpen)
    return () => window.removeEventListener(OPEN_SPIN_WHEEL_EVENT, handleOpen)
  }, [])

  const sliceAngle = 360 / NOMA_WHEEL_PRIZES.length

  const handleSpin = () => {
    if (spinning || wonPrize) return
    const targetIdx = pickWeightedWheelIndex()
    const prize = NOMA_WHEEL_PRIZES[targetIdx]

    // Pointer sits at 12 o'clock (-90deg). Center of slice `i` is at i * sliceAngle + sliceAngle/2
    const sliceCenterDeg = targetIdx * sliceAngle + sliceAngle / 2
    const jitter = (Math.random() - 0.5) * (sliceAngle * 0.45)
    const targetRotation = 360 * 6 + (360 - sliceCenterDeg) + jitter

    setSpinning(true)
    setRotation(targetRotation)

    window.setTimeout(() => {
      setSpinning(false)
      setWonPrize(prize)
      try {
        localStorage.setItem(WHEEL_STORAGE_KEY, JSON.stringify({ code: prize.code }))
        localStorage.setItem('noma_saved_promo', prize.code)
      } catch {
        // Ignore storage error
      }
      toast.success(`You won ${prize.shortLabel}! Code ${prize.code} auto-applied for Checkout.`)
    }, 4300)
  }

  const handleCopyCode = () => {
    if (!wonPrize) return
    try {
      navigator.clipboard?.writeText(wonPrize.code)
      localStorage.setItem('noma_saved_promo', wonPrize.code)
    } catch {
      // Ignore
    }
    setCopied(true)
    toast.success(`Copied ${wonPrize.code} — ready at Checkout!`)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      {/* Calm Floating Trigger Pill (Bottom-Left, Opposite WhatsApp) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={wonPrize ? `View your won promo code ${wonPrize.code}` : 'Spin & Win a Shop Noma reward'}
        className="fixed bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-3.5 text-xs font-bold text-slate-900 shadow-lg transition-transform hover:scale-[1.03] hover:border-[#1049EB] sm:bottom-6 sm:left-5"
      >
        <img
          src="/images/promo-banner-gift.jpg"
          alt=""
          className="h-7 w-7 rounded-full border border-slate-100 bg-white object-contain"
        />
        <span>{wonPrize ? `Code: ${wonPrize.code}` : 'Spin & Win'}</span>
      </button>

      {/* Editorial Spin-the-Wheel Modal */}
      <AnimatePresence>
        {open ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
            onClick={() => !spinning && setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl"
            >
              {/* Top Close Button */}
              <button
                type="button"
                disabled={spinning}
                onClick={() => setOpen(false)}
                aria-label="Close reward wheel"
                className="absolute right-3.5 top-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100/90 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-950 disabled:opacity-40"
              >
                <X size={16} weight="bold" />
              </button>

              {/* Editorial Celebration Illustration Header */}
              <div className="border-b border-slate-100 bg-white px-6 pt-5 pb-3 text-center">
                <img
                  src="/images/spin-wheel-editorial.jpg"
                  alt="Shop Noma Spin & Win celebration"
                  className="mx-auto h-28 w-auto object-contain sm:h-32"
                />
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#1049EB]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#1049EB]">
                  <Sparkle size={11} weight="fill" className="text-[#FEB719]" />
                  <span>Shop Noma Rewards</span>
                </span>
                <h2 className="mt-2 text-xl font-extrabold tracking-tight text-slate-950">
                  {wonPrize ? `You Won ${wonPrize.shortLabel}!` : 'Spin to Unlock Your Discount'}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {wonPrize
                    ? `${wonPrize.fullLabel}. Your code is saved and ready at Checkout.`
                    : 'One complimentary spin per visitor — your reward applies automatically at Checkout.'}
                </p>
              </div>

              {/* Crisp SVG Wheel */}
              <div className="flex flex-col items-center px-6 py-5">
                <div className="relative flex items-center justify-center">
                  {/* Top Golden Pointer Pin */}
                  <div
                    aria-hidden="true"
                    className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2"
                  >
                    <svg width="26" height="28" viewBox="0 0 26 28" fill="none">
                      <path
                        d="M13 27L2 6C2 3.2 4.2 1 7 1H19C21.8 1 24 3.2 24 6L13 27Z"
                        fill="#FEB719"
                        stroke="#0F172A"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>

                  {/* Rotating Wheel Container */}
                  <div
                    className="h-64 w-64 rounded-full border-4 border-slate-950 shadow-lg sm:h-72 sm:w-72"
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      transition: spinning
                        ? 'transform 4.2s cubic-bezier(0.15, 0.85, 0.18, 1)'
                        : 'none',
                    }}
                  >
                    <svg viewBox="0 0 200 200" className="h-full w-full">
                      {NOMA_WHEEL_PRIZES.map((prize, idx) => {
                        const startRad = ((idx * sliceAngle - 90) * Math.PI) / 180
                        const endRad = (((idx + 1) * sliceAngle - 90) * Math.PI) / 180
                        const x1 = 100 + 100 * Math.cos(startRad)
                        const y1 = 100 + 100 * Math.sin(startRad)
                        const x2 = 100 + 100 * Math.cos(endRad)
                        const y2 = 100 + 100 * Math.sin(endRad)
                        const midDeg = idx * sliceAngle + sliceAngle / 2 - 90
                        return (
                          <g key={prize.id}>
                            <path
                              d={`M100,100 L${x1},${y1} A100,100 0 0,1 ${x2},${y2} Z`}
                              fill={prize.sliceBg}
                              stroke="#E2E8F0"
                              strokeWidth="0.8"
                            />
                            <text
                              x="100"
                              y="100"
                              fill={prize.sliceText}
                              fontSize="8.5"
                              fontWeight="800"
                              textAnchor="end"
                              dominantBaseline="middle"
                              transform={`rotate(${midDeg}, 100, 100) translate(86, 0)`}
                              style={{ letterSpacing: '0.04em' }}
                            >
                              {prize.shortLabel}
                            </text>
                          </g>
                        )
                      })}
                      <circle cx="100" cy="100" r="20" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
                      <circle cx="100" cy="100" r="8" fill="#1049EB" />
                    </svg>
                  </div>
                </div>

                {/* Action Area */}
                <div className="mt-6 w-full">
                  {wonPrize ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3">
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Your Reward Code
                          </span>
                          <span className="font-mono text-lg font-extrabold tracking-widest text-slate-950">
                            {wonPrize.code}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-950 px-4 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          {copied ? <Check size={14} weight="bold" /> : <Copy size={14} weight="bold" />}
                          <span>{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>

                      <Link
                        to="/catalog"
                        onClick={() => setOpen(false)}
                        className="flex h-11 w-full items-center justify-center rounded-full bg-[#1049EB] text-xs font-bold text-white transition-colors hover:bg-[#0D3EC7]"
                      >
                        Shop Now (Code Auto-Applied at Checkout)
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={spinning}
                      onClick={handleSpin}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1049EB] text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0D3EC7] disabled:opacity-60"
                    >
                      <Sparkle size={16} weight="fill" className="text-[#FEB719]" />
                      <span>{spinning ? 'Spinning...' : 'Spin the Wheel Now'}</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
