import type { PromoCode } from '../store/adminStore'

export interface WheelPrize {
  id: string
  shortLabel: string
  subLabel: string
  fullLabel: string
  code: string
  type: 'percent' | 'fixed' | 'free-shipping' | 'no-win'
  value: number
  minOrderAmount: number
  weight: number
  sliceBg: string
  sliceText: string
  isNoWin?: boolean
}

export const NOMA_WHEEL_PRIZES: WheelPrize[] = [
  {
    id: 'p-5-off',
    shortLabel: '5% OFF',
    subLabel: 'ANY ORDER',
    fullLabel: '5% Off Your Entire Order',
    code: 'NOMA5',
    type: 'percent',
    value: 5,
    minOrderAmount: 0,
    weight: 18,
    sliceBg: '#1049EB',
    sliceText: '#FFFFFF',
  },
  {
    id: 'p-10-off',
    shortLabel: '10% OFF',
    subLabel: '₦20K+ ORDER',
    fullLabel: '10% Off Orders ₦20,000+',
    code: 'NOMA10',
    type: 'percent',
    value: 10,
    minOrderAmount: 20000,
    weight: 13,
    sliceBg: '#FFFFFF',
    sliceText: '#0F172A',
  },
  {
    id: 'p-2k-off',
    shortLabel: '₦2,000 OFF',
    subLabel: '₦15K+ ORDER',
    fullLabel: '₦2,000 Off Orders ₦15,000+',
    code: 'NOMA2K',
    type: 'fixed',
    value: 2000,
    minOrderAmount: 15000,
    weight: 10,
    sliceBg: '#FEB719',
    sliceText: '#0F172A',
  },
  {
    id: 'p-free-ship',
    shortLabel: 'FREE DELIVERY',
    subLabel: '₦25K+ ORDER',
    fullLabel: 'Free Delivery on Orders ₦25,000+',
    code: 'FREESHIP',
    type: 'free-shipping',
    value: 0,
    minOrderAmount: 25000,
    weight: 6,
    sliceBg: '#0F172A',
    sliceText: '#FFFFFF',
  },
  {
    id: 'p-15-rare',
    shortLabel: '15% OFF',
    subLabel: 'VIP JACKPOT',
    fullLabel: 'Rare VIP Jackpot — 15% Off Orders ₦35,000+',
    code: 'NOMA15',
    type: 'percent',
    value: 15,
    minOrderAmount: 35000,
    weight: 3,
    sliceBg: '#EFF6FF',
    sliceText: '#1049EB',
  },
  {
    id: 'p-try-again',
    shortLabel: 'TRY AGAIN',
    subLabel: 'OOPS! NEXT TIME',
    fullLabel: 'Oops! You didn’t win a reward this time — better luck on our next drop!',
    code: '',
    type: 'no-win',
    value: 0,
    minOrderAmount: 0,
    weight: 50,
    sliceBg: '#FFFBEB',
    sliceText: '#0F172A',
    isNoWin: true,
  },
]

export const WHEEL_PROMO_CODES: PromoCode[] = NOMA_WHEEL_PRIZES.filter(
  (p): p is WheelPrize & { type: 'percent' | 'fixed' | 'free-shipping' } =>
    !p.isNoWin && p.type !== 'no-win',
).map((p) => ({
  code: p.code,
  label: p.fullLabel,
  type: p.type,
  value: p.value,
  minOrderAmount: p.minOrderAmount,
  active: true,
}))

export function pickWeightedWheelIndex(): number {
  const totalWeight = NOMA_WHEEL_PRIZES.reduce((sum, p) => sum + p.weight, 0)
  let rand01 = Math.random()
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    rand01 = buf[0] / (0xffffffff + 1)
  }
  let roll = rand01 * totalWeight
  for (let i = 0; i < NOMA_WHEEL_PRIZES.length; i += 1) {
    roll -= NOMA_WHEEL_PRIZES[i].weight
    if (roll <= 0) return i
  }
  return 0
}

export const WHEEL_STORAGE_KEY = 'noma_spin_wheel_prize_v1'
