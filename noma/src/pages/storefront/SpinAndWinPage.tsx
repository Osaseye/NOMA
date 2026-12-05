import {
  ArrowLeft,
  ArrowRight,
  ArrowsClockwise,
  Check,
  Copy,
  Gift,
  Sparkle,
  Ticket,
} from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  NOMA_WHEEL_PRIZES,
  pickWeightedWheelIndex,
  WHEEL_STORAGE_KEY,
  type WheelPrize,
} from '../../constants/wheelPrizes'
import { loadBrandFont } from '../../features/brand-stores/brandThemeUtils'

interface ConfettiParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rotation: number
  vRot: number
  shape: 'rect' | 'circle'
  opacity: number
}

function readSavedPrize(): WheelPrize | null {
  try {
    const raw = localStorage.getItem(WHEEL_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { code?: string }
    return NOMA_WHEEL_PRIZES.find((p) => !p.isSpinAgain && p.code === parsed?.code) || null
  } catch {
    return null
  }
}

export function SpinAndWinPage() {
  const prefersReducedMotion = useReducedMotion()
  const [spinning, setSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [wonPrize, setWonPrize] = useState<WheelPrize | null>(() => readSavedPrize())
  const [spinAgainNotice, setSpinAgainNotice] = useState(false)
  const [bulbTick, setBulbTick] = useState(0)
  const [copied, setCopied] = useState(false)
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const confettiRafRef = useRef<number | null>(null)

  const sliceAngle = 360 / NOMA_WHEEL_PRIZES.length

  // Load distinctive editorial display font for the wheel slices
  useEffect(() => {
    loadBrandFont('syne-avantgarde')
  }, [])

  // Animate outer ticker bulbs faster while spinning, gently when idle
  useEffect(() => {
    const interval = window.setInterval(
      () => setBulbTick((t) => (t + 1) % 2),
      spinning ? 140 : 750,
    )
    return () => window.clearInterval(interval)
  }, [spinning])

  // Clean up confetti animation frame on unmount
  useEffect(() => {
    return () => {
      if (confettiRafRef.current) cancelAnimationFrame(confettiRafRef.current)
    }
  }, [])

  const launchConfetti = () => {
    const canvas = confettiCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isMobile = window.innerWidth < 768
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    const cw = window.innerWidth
    const ch = window.innerHeight
    canvas.width = Math.round(cw * dpr)
    canvas.height = Math.round(ch * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const colors = ['#1049EB', '#FEB719', '#0F172A', '#3B82F6', '#FDE047']
    const particles: ConfettiParticle[] = []
    const count = isMobile ? 55 : 90

    for (let i = 0; i < count; i += 1) {
      const fromLeft = i % 2 === 0
      const originX = fromLeft ? cw * 0.2 : cw * 0.8
      const originY = ch * 0.42
      const spreadAngle = fromLeft
        ? -Math.PI / 3 + (Math.random() - 0.5) * 1.0
        : (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 1.0
      const speed = (isMobile ? 420 : 540) + Math.random() * 420
      particles.push({
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed - 120,
        size: isMobile ? 6 + Math.random() * 5 : 7 + Math.random() * 6,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        shape: i % 3 === 0 ? 'circle' : 'rect',
        opacity: 1,
      })
    }

    if (confettiRafRef.current) cancelAnimationFrame(confettiRafRef.current)
    let lastTs = performance.now()

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.04)
      lastTs = now

      ctx.clearRect(0, 0, cw, ch)
      let alive = 0
      for (const p of particles) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += 1150 * dt // crisp delta-time gravity (fast & smooth on 60Hz/30Hz mobile)
        p.vx *= 1 - 0.6 * dt
        p.rotation += p.vRot * dt
        if (p.y > ch * 0.68) {
          p.opacity = Math.max(0, p.opacity - 2.2 * dt)
        }
        if (p.opacity > 0.02 && p.y < ch + 30) {
          alive += 1
          ctx.save()
          ctx.globalAlpha = p.opacity
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rotation)
          ctx.fillStyle = p.color
          if (p.shape === 'circle') {
            ctx.beginPath()
            ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2)
            ctx.fill()
          } else {
            ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.58)
          }
          ctx.restore()
        }
      }
      if (alive > 0) {
        confettiRafRef.current = requestAnimationFrame(tick)
      } else {
        ctx.clearRect(0, 0, cw, ch)
      }
    }

    confettiRafRef.current = requestAnimationFrame(tick)
  }

  const handleSpin = () => {
    if (spinning || wonPrize) return
    setSpinAgainNotice(false)

    const targetIdx = pickWeightedWheelIndex()
    const prize = NOMA_WHEEL_PRIZES[targetIdx]

    const sliceCenterDeg = targetIdx * sliceAngle + sliceAngle / 2
    const jitter = (Math.random() - 0.5) * (sliceAngle * 0.42)

    // Always advance cleanly forward from current rotation (handles SPIN AGAIN smoothly!)
    const currentBase = Math.ceil(rotation / 360) * 360
    const nextRotation = currentBase + 360 * 7 + (360 - sliceCenterDeg) + jitter

    setSpinning(true)
    setRotation(nextRotation)

    window.setTimeout(() => {
      setSpinning(false)
      if (prize.isSpinAgain) {
        setSpinAgainNotice(true)
        toast.info('Lucky Break! You landed on SPIN AGAIN — tap to spin again for free!')
        return
      }
      setWonPrize(prize)
      launchConfetti()
      try {
        localStorage.setItem(WHEEL_STORAGE_KEY, JSON.stringify({ code: prize.code }))
        localStorage.setItem('noma_saved_promo', prize.code)
      } catch {
        // Ignore storage error
      }
      toast.success(`You won ${prize.shortLabel}! Code ${prize.code} auto-applied for Checkout.`)
    }, 4600)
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

  // 24 perimeter bulbs around the wheel bezel
  const bulbs = Array.from({ length: 24 }, (_, idx) => {
    const angleRad = ((idx * 15 - 90) * Math.PI) / 180
    return {
      idx,
      cx: 120 + 112 * Math.cos(angleRad),
      cy: 120 + 112 * Math.sin(angleRad),
      lit: idx % 2 === bulbTick,
    }
  })

  return (
    <div className="relative min-h-[88vh] overflow-hidden bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#FFFFFF] pb-20 pt-6">
      <Helmet>
        <title>Spin &amp; Win Rewards | Shop Noma</title>
        <meta
          name="description"
          content="Spin the official Shop Noma reward wheel to unlock instant discounts up to 15% OFF or Free Delivery on your next order."
        />
      </Helmet>

      {/* Full-Screen Confetti Canvas Overlay */}
      <canvas
        ref={confettiCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      />

      {/* Floating Editorial Shop Noma Spot Illustrations */}
      <motion.img
        src="/images/spin-float-ticket.jpg"
        alt=""
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -14, 0], rotate: [-6, -2, -6] }
        }
        transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-4 top-20 hidden w-28 select-none mix-blend-multiply opacity-90 lg:block xl:left-12 xl:w-36"
      />
      <motion.img
        src="/images/spin-float-coin.jpg"
        alt=""
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, 14, 0], rotate: [8, 14, 8] }
        }
        transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        className="pointer-events-none absolute right-6 top-24 hidden w-24 select-none mix-blend-multiply opacity-90 lg:block xl:right-14 xl:w-32"
      />
      <motion.img
        src="/images/spin-float-bag.jpg"
        alt=""
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -12, 0], rotate: [4, -2, 4] }
        }
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        className="pointer-events-none absolute bottom-16 left-6 hidden w-28 select-none mix-blend-multiply opacity-90 lg:block xl:left-14 xl:w-36"
      />
      <motion.img
        src="/images/promo-banner-gift.jpg"
        alt=""
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, 12, 0], rotate: [-5, 2, -5] }
        }
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
        className="pointer-events-none absolute bottom-20 right-6 hidden w-28 select-none mix-blend-multiply opacity-90 lg:block xl:right-14 xl:w-32"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-950"
        >
          <ArrowLeft size={14} weight="bold" />
          <span>Back to Shop Noma</span>
        </Link>

        {/* Page Hero Heading */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mx-auto mt-4 max-w-2xl text-center"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1049EB]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#1049EB]">
            <Sparkle size={13} weight="fill" className="text-[#FEB719]" />
            <span>Shop Noma Instant Rewards</span>
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            Spin the Wheel &amp; Unlock Your Launch Perk
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 sm:text-base">
            Tap once to spin — win instant discounts up to <strong>15% OFF</strong>,{' '}
            <strong>Free Delivery</strong>, or a <strong>Free Bonus Spin</strong>. Your winning
            code auto-applies straight to Checkout.
          </p>
        </motion.div>

        {/* Main Interactive Stage: Big Wheel Left + Prize/Win Panel Right */}
        <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left: Oversized Detailed Centerpiece Wheel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center lg:col-span-7"
          >
            <div className="relative flex items-center justify-center">
              {/* Soft Royal Blue / Gold Ambient Halo Behind Wheel */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr from-[#1049EB]/12 via-[#FEB719]/15 to-[#1049EB]/10 blur-2xl"
              />

              {/* Animated Bouncing Golden Pointer Pin at 12 O'Clock */}
              <motion.div
                aria-hidden="true"
                animate={spinning ? { rotate: [0, -14, 0, -10, 0] } : { rotate: 0 }}
                transition={
                  spinning
                    ? { duration: 0.22, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0.3 }
                }
                style={{ originX: 0.5, originY: 0.15 }}
                className="absolute -top-4 left-1/2 z-30 -translate-x-1/2 drop-shadow-md"
              >
                <svg width="36" height="42" viewBox="0 0 36 42" fill="none">
                  <path
                    d="M18 40L4 12C2.2 8.2 4.8 3 9 3H27C31.2 3 33.8 8.2 32 12L18 40Z"
                    fill="#FEB719"
                    stroke="#0F172A"
                    strokeWidth="2.6"
                  />
                  <circle cx="18" cy="13" r="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
                </svg>
              </motion.div>

              {/* Outer Bezel with 24 Blinking Perimeter Bulbs */}
              <div className="relative h-[340px] w-[340px] sm:h-[430px] sm:w-[430px]">
                <svg
                  viewBox="0 0 240 240"
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full drop-shadow-xl"
                >
                  <circle
                    cx="120"
                    cy="120"
                    r="118"
                    fill="#0F172A"
                    stroke="#FEB719"
                    strokeWidth="3"
                  />
                  {bulbs.map((b) => (
                    <circle
                      key={b.idx}
                      cx={b.cx}
                      cy={b.cy}
                      r={b.lit ? 3.2 : 2.3}
                      fill={b.lit ? '#FEB719' : '#475569'}
                    />
                  ))}
                </svg>

                {/* Rotating High-Detail Wheel Disc */}
                <div
                  className="absolute inset-[17px] z-20 overflow-hidden rounded-full border-[3px] border-[#FEB719] bg-white shadow-inner sm:inset-[22px]"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: spinning
                      ? 'transform 4.5s cubic-bezier(0.14, 0.86, 0.16, 1)'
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
                            stroke="#CBD5E1"
                            strokeWidth="0.9"
                          />
                          <g transform={`rotate(${midDeg}, 100, 100)`}>
                            <text
                              x="160"
                              y="96.5"
                              fill={prize.sliceText}
                              fontSize="8.6"
                              fontWeight="800"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              style={{
                                fontFamily: '"Syne", "Plus Jakarta Sans", sans-serif',
                                letterSpacing: '0.02em',
                              }}
                            >
                              {prize.shortLabel}
                            </text>
                            <text
                              x="160"
                              y="107"
                              fill={prize.sliceText}
                              fontSize="4.8"
                              fontWeight="700"
                              opacity="0.78"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              style={{
                                fontFamily: '"Plus Jakarta Sans", sans-serif',
                                letterSpacing: '0.1em',
                              }}
                            >
                              {prize.subLabel}
                            </text>
                          </g>
                        </g>
                      )
                    })}
                    {/* Decorative Inner Ring */}
                    <circle
                      cx="100"
                      cy="100"
                      r="25"
                      fill="#FFFFFF"
                      stroke="#0F172A"
                      strokeWidth="3"
                    />
                    <circle cx="100" cy="100" r="19" fill="#1049EB" />
                    <text
                      x="100"
                      y="101"
                      fill="#FFFFFF"
                      fontSize="7"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      style={{ letterSpacing: '0.12em' }}
                    >
                      SPIN
                    </text>
                  </svg>
                </div>

                {/* Clickable Center Hub Trigger */}
                <button
                  type="button"
                  disabled={spinning || Boolean(wonPrize)}
                  onClick={handleSpin}
                  aria-label="Spin the Shop Noma wheel"
                  className="absolute left-1/2 top-1/2 z-30 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform hover:scale-105 active:scale-95 disabled:cursor-default sm:h-20 sm:w-20"
                />
              </div>
            </div>

            {/* Primary Spin CTA Below Wheel */}
            <div className="mt-7 w-full max-w-sm">
              {!wonPrize ? (
                <motion.button
                  type="button"
                  whileHover={spinning ? undefined : { scale: 1.02 }}
                  whileTap={spinning ? undefined : { scale: 0.98 }}
                  disabled={spinning}
                  onClick={handleSpin}
                  className="flex h-13 w-full items-center justify-center gap-2.5 rounded-full bg-[#1049EB] px-6 text-sm font-extrabold text-white shadow-lg shadow-[#1049EB]/20 transition-colors hover:bg-[#0D3EC7] disabled:opacity-60"
                >
                  {spinAgainNotice ? (
                    <ArrowsClockwise size={18} weight="bold" className="text-[#FEB719]" />
                  ) : (
                    <Sparkle size={18} weight="fill" className="text-[#FEB719]" />
                  )}
                  <span>
                    {spinning
                      ? 'Spinning the Wheel...'
                      : spinAgainNotice
                        ? 'Spin Again for Free!'
                        : 'Tap to Spin & Win Now'}
                  </span>
                </motion.button>
              ) : null}
            </div>
          </motion.div>

          {/* Right: Editorial Celebration / Live Reward Card + Prize Breakdown */}
          <div className="space-y-5 lg:col-span-5">
            <AnimatePresence mode="wait">
              {wonPrize ? (
                <motion.div
                  key="won-card"
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35 }}
                  className="overflow-hidden rounded-3xl border-2 border-[#1049EB]/25 bg-white p-6 shadow-xl"
                >
                  <img
                    src="/images/spin-wheel-editorial.jpg"
                    alt="Congratulations on your Shop Noma reward"
                    className="mx-auto h-36 w-auto object-contain"
                  />
                  <div className="mt-3 text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1049EB]/20 bg-[#1049EB]/8 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1049EB]">
                      <Sparkle size={12} weight="fill" className="text-[#FEB719]" />
                      <span>Reward Unlocked</span>
                    </span>
                    <h2 className="mt-2 text-2xl font-extrabold text-slate-950">
                      You Won {wonPrize.shortLabel}!
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">{wonPrize.fullLabel}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3.5">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Auto-Applied Promo Code
                      </span>
                      <span className="font-mono text-xl font-extrabold tracking-widest text-slate-950">
                        {wonPrize.code}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-slate-950 px-4 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      {copied ? <Check size={14} weight="bold" /> : <Copy size={14} weight="bold" />}
                      <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="mt-4 flex flex-col gap-2.5">
                    <Link
                      to="/catalog"
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1049EB] text-sm font-bold text-white transition-colors hover:bg-[#0D3EC7]"
                    >
                      <span>Start Shopping Now</span>
                      <ArrowRight size={16} weight="bold" />
                    </Link>
                    <button
                      type="button"
                      onClick={launchConfetti}
                      className="text-xs font-semibold text-slate-400 hover:text-slate-700"
                    >
                      Replay confetti celebration
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="info-card"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm"
                >
                  {spinAgainNotice ? (
                    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#FEB719]/50 bg-[#FFFBEB] p-3.5 text-xs">
                      <ArrowsClockwise size={20} weight="bold" className="shrink-0 text-[#B45309]" />
                      <div>
                        <strong className="block text-slate-950">
                          You landed on SPIN AGAIN!
                        </strong>
                        <span className="text-slate-600">
                          Tap the wheel or button to take your free bonus spin right now.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-4 flex items-center gap-3">
                      <img
                        src="/images/spin-wheel-editorial.jpg"
                        alt="Shop Noma Rewards"
                        className="h-16 w-24 shrink-0 rounded-xl bg-slate-50 object-contain p-1"
                      />
                      <div>
                        <h2 className="text-base font-extrabold text-slate-950">
                          What You Can Win Today
                        </h2>
                        <p className="text-xs text-slate-500">
                          Zero sign-up required — spin immediately &amp; save at Checkout.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {NOMA_WHEEL_PRIZES.map((prize) => (
                      <div
                        key={prize.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-slate-300"
                            style={{ backgroundColor: prize.sliceBg }}
                          />
                          <span className="font-bold text-slate-900">{prize.shortLabel}</span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {prize.isSpinAgain
                            ? 'Free extra spin'
                            : prize.minOrderAmount > 0
                              ? `Orders ₦${prize.minOrderAmount.toLocaleString('en-NG')}+`
                              : 'No minimum spend'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Ticket size={13} /> 1 reward per visitor
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Gift size={13} /> Auto-applied at Checkout
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}
