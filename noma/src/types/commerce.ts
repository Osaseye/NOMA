export type CategoryId =
  | 'electronics'
  | 'appliances'
  | 'cooking'
  | 'kitchen'
  | 'phones'
  | 'home-essentials'
  | 'outdoor'
  | 'bicycles'
  | 'wines'
  | 'general'
  | 'clothing'

export type OrderStatus = 'placed' | 'processing' | 'packed' | 'dispatched' | 'delivered' | 'cancelled'

export type ProductReview = {
  id: string
  productId: string
  productName?: string
  author: string
  email?: string
  rating: number
  date: string
  title?: string
  comment: string
  verifiedPurchase?: boolean
  status: 'approved' | 'pending' | 'rejected'
}

export type ProductSizeVariant = {
  size: string
  stockQty: number
}

export type Product = {
  id: string
  slug: string
  name: string
  category: CategoryId
  subCategory?: string
  subcategory?: string
  supplierId?: string
  supplierName?: string
  finalPrice: number
  basePrice: number
  compareAtPrice?: number
  stockQty: number
  rating: number
  reviewsCount?: number
  image: string
  images?: string[]
  badge: string
  discountBadge?: string
  brand?: string
  bulky?: boolean
  description: string
  specs: string[]
  whatsInTheBox?: string[]
  keyFeatures?: string[]
  sizes?: ProductSizeVariant[]
}

export type Supplier = {
  id: string
  name: string
  contactPerson: string
  phone: string
  email?: string
  address?: string
  paymentTerms?: string
  notes?: string
  logo?: string
  image?: string
  createdAt?: string
}

export type SubCategory = {
  id: string
  label: string
  parentId: string
  image?: string
  ageGroup?: 'Adults' | 'Children' | 'Babies' | 'All Ages'
  genderTarget?: 'Men' | 'Women' | 'Unisex' | 'Boys' | 'Girls'
}

export type Category = {
  id: CategoryId | string
  label: string
  defaultMarkupPercent: number
  merchandisingLine: string
  image?: string
  subcategories?: SubCategory[]
}

export type CartLine = {
  productId: string
  quantity: number
}

export type CartLineEntry = {
  key: string
  productId: string
  size?: string
  quantity: number
}

export type OrderItem = {
  productId: string
  slug: string
  name: string
  image: string
  unitPrice: number
  basePrice: number
  quantity: number
  size?: string
}

export type Order = {
  id: string
  customer: string
  phone: string
  status: OrderStatus
  total: number
  deliveryFee: number
  deliveryArea: string
  baseAmountOwed: number
  markupEarned: number
  paymentRef: string
  items?: OrderItem[]
  email?: string
  deliveryMethod?: 'standard' | 'express'
  paymentMethod?: string
  address?: string
  city?: string
  state?: string
  neighborhood?: string
  createdAt?: string
  userId?: string
}

export type Customer = {
  id: string
  name: string
  phone: string
  email?: string
  lifetimeValue: number
  orders: number
  isGuest?: boolean
}

export type VendorApplicationStatus = 'pending' | 'approved' | 'declined'

export type VendorApplication = {
  id: string
  brandName: string
  contactName: string
  whatsappNumber: string
  email: string
  socialHandle: string
  location: string
  primaryCategory: string
  catalogSize: '1-10' | '11-50' | '50+'
  businessType: 'retail' | 'wholesale' | 'both'
  brandPitch: string
  preferredHandle?: string
  brandAesthetic?: string
  status: VendorApplicationStatus
  createdAt: string
  reviewedAt?: string
  notes?: string
}

export type RefundResolution = 'size_exchange' | 'bank_refund' | 'replacement'
export type RefundStatus = 'pending' | 'approved' | 'refunded' | 'declined'

export type RefundRequest = {
  id: string
  orderId: string
  customerName: string
  customerEmail: string
  customerPhone: string
  itemSummary: string
  orderTotal: number
  resolution: RefundResolution
  reason: string
  details?: string
  requestedSize?: string
  proofImages?: string[]
  bankName?: string
  accountNumber?: string
  accountName?: string
  freePickupEligible: boolean
  status: RefundStatus
  refundReference?: string
  adminNote?: string
  createdAt: string
  updatedAt?: string
}
