import type { PromoCode } from '../store/adminStore'

export interface WheelPrize {
  id: string
  shortLabel: string
  fullLabel: string
  code: string
  type: 'percent' | 'fixed' | 'free-shipping'
  value: number
  minOrderAmount: number
  weight: number
  sliceBg: string
  sliceText: string
}

export const NOMA_WHEEL_PRIZES: WheelPrize[] = [
  {
    id: 'p-5-off',
    shortLabel: '5% OFF',
    fullLabel: '5% Off Your Order',
    code: 'NOMA5',
    type: 'percent',
    value: 5,
    minOrderAmount: 0,
    weight: 28,
    sliceBg: '#1049EB',
    sliceText: '#FFFFFF',
  },
  {
    id: 'p-10-off',
    shortLabel: '10% OFF',
    fullLabel: '10% Off Orders ₦20,000+',
    code: 'NOMA10',
    type: 'percent',
    value: 10,
    minOrderAmount: 20000,
    weight: 22,
    sliceBg: '#FFFFFF',
    sliceText: '#0F172A',
  },
  {
    id: 'p-2k-off',
    shortLabel: '₦2,000 OFF',
    fullLabel: '₦2,000 Off Orders ₦15,000+',
    code: 'NOMA2K',
    type: 'fixed',
    value: 2000,
    minOrderAmount: 15000,
    weight: 20,
    sliceBg: '#FEB719',
    sliceText: '#0F172A',
  },
  {
    id: 'p-free-ship',
    shortLabel: 'FREE DELIVERY',
    fullLabel: 'Free Delivery on Orders ₦25,000+',
    code: 'FREESHIP',
    type: 'free-shipping',
    value: 0,
    minOrderAmount: 25000,
    weight: 12,
    sliceBg: '#0F172A',
    sliceText: '#FFFFFF',
  },
  {
    id: 'p-15-rare',
    shortLabel: '15% OFF',
    fullLabel: 'Rare Jackpot — 15% Off Orders ₦35,000+',
    code: 'NOMA15',
    type: 'percent',
    value: 15,
    minOrderAmount: 35000,
    weight: 5,
    sliceBg: '#EFF6FF',
    sliceText: '#1049EB',
  },
  {
    id: 'p-bonus-5',
    shortLabel: 'BONUS 5%',
    fullLabel: 'Bonus 5% Off Any Order',
    code: 'BONUS5',
    type: 'percent',
    value: 5,
    minOrderAmount: 0,
    weight: 13,
    sliceBg: '#FFFBEB',
    sliceText: '#0F172A',
  },
]

export const WHEEL_PROMO_CODES: PromoCode[] = NOMA_WHEEL_PRIZES.map((p) => ({
  code: p.code,
  label: p.fullLabel,
  type: p.type,
  value: p.value,
  minOrderAmount: p.minOrderAmount,
  active: true,
}))

export function pickWeightedWheelIndex(): number {
  const totalWeight = NOMA_WHEEL_PRIZES.reduce((sum, p) => sum + p.weight, 0)
  let roll = Math.random() * totalWeight
  for (let i = 0; i < NOMA_WHEEL_PRIZES.length; i += 1) {
    roll -= NOMA_WHEEL_PRIZES[i].weight
    if (roll <= 0) return i
  }
  return 0
}

export const OPEN_SPIN_WHEEL_EVENT = 'noma:open-spin-wheel'
export const WHEEL_STORAGE_KEY = 'noma_spin_wheel_prize_v1'
