/**
 * Lightweight, privacy-safe Analytics & Ad Pixel dispatcher for Shop Noma.
 * Initializes Google Analytics 4 (gtag), Meta Pixel (fbq), and TikTok Pixel (ttq)
 * only when their IDs are configured in Admin -> Settings.
 */

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
    fbq?: (...args: unknown[]) => void
    _fbq?: unknown
    ttq?: {
      track?: (event: string, data?: Record<string, unknown>) => void
      page?: () => void
    }
  }
}

let initializedGaId = ''
let initializedMetaId = ''
let initializedTiktokId = ''

export function initAnalyticsPixels(config: {
  gaMeasurementId?: string
  metaPixelId?: string
  tiktokPixelId?: string
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const gaId = config.gaMeasurementId?.trim() || ''
  if (gaId && gaId !== initializedGaId) {
    initializedGaId = gaId
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`
    document.head.appendChild(script)

    window.dataLayer = window.dataLayer || []
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args)
    }
    window.gtag('js', new Date())
    window.gtag('config', gaId)
  }

  const metaId = config.metaPixelId?.trim() || ''
  if (metaId && metaId !== initializedMetaId) {
    initializedMetaId = metaId
    const fbqFn = function fbq(...args: unknown[]) {
      const fn = fbqFn as unknown as { callMethod?: (...a: unknown[]) => void; queue: unknown[] }
      if (fn.callMethod) fn.callMethod(...args)
      else fn.queue.push(args)
    } as unknown as ((...args: unknown[]) => void) & {
      queue: unknown[]
      loaded: boolean
      version: string
    }
    fbqFn.queue = []
    fbqFn.loaded = true
    fbqFn.version = '2.0'
    window.fbq = fbqFn
    window._fbq = fbqFn

    const script = document.createElement('script')
    script.async = true
    script.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(script)
    window.fbq('init', metaId)
    window.fbq('track', 'PageView')
  }

  const tiktokId = config.tiktokPixelId?.trim() || ''
  if (tiktokId && tiktokId !== initializedTiktokId) {
    initializedTiktokId = tiktokId
    const script = document.createElement('script')
    script.async = true
    script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(tiktokId)}&lib=ttq`
    document.head.appendChild(script)
  }
}

export function trackViewProduct(product: {
  id: string
  name: string
  price: number
  category?: string
}): void {
  try {
    window.gtag?.('event', 'view_item', {
      currency: 'NGN',
      value: product.price,
      items: [{ item_id: product.id, item_name: product.name, item_category: product.category, price: product.price }],
    })
    window.fbq?.('track', 'ViewContent', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      value: product.price,
      currency: 'NGN',
    })
    window.ttq?.track?.('ViewContent', {
      content_id: product.id,
      content_name: product.name,
      value: product.price,
      currency: 'NGN',
    })
  } catch {
    // Non-critical analytics
  }
}

export function trackAddToCart(product: {
  id: string
  name: string
  price: number
  quantity?: number
}): void {
  const qty = product.quantity || 1
  try {
    window.gtag?.('event', 'add_to_cart', {
      currency: 'NGN',
      value: product.price * qty,
      items: [{ item_id: product.id, item_name: product.name, price: product.price, quantity: qty }],
    })
    window.fbq?.('track', 'AddToCart', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      value: product.price * qty,
      currency: 'NGN',
    })
    window.ttq?.track?.('AddToCart', {
      content_id: product.id,
      content_name: product.name,
      quantity: qty,
      value: product.price * qty,
      currency: 'NGN',
    })
  } catch {
    // Non-critical analytics
  }
}

export function trackBeginCheckout(total: number, itemCount: number): void {
  try {
    window.gtag?.('event', 'begin_checkout', { currency: 'NGN', value: total })
    window.fbq?.('track', 'InitiateCheckout', { value: total, currency: 'NGN', num_items: itemCount })
    window.ttq?.track?.('InitiateCheckout', { value: total, currency: 'NGN' })
  } catch {
    // Non-critical analytics
  }
}

export function trackPurchase(order: {
  id: string
  total: number
  items?: { productId: string; name: string; unitPrice: number; quantity: number }[]
}): void {
  try {
    window.gtag?.('event', 'purchase', {
      transaction_id: order.id,
      currency: 'NGN',
      value: order.total,
      items: (order.items || []).map((i) => ({
        item_id: i.productId,
        item_name: i.name,
        price: i.unitPrice,
        quantity: i.quantity,
      })),
    })
    window.fbq?.('track', 'Purchase', {
      value: order.total,
      currency: 'NGN',
      content_ids: (order.items || []).map((i) => i.productId),
      content_type: 'product',
    })
    window.ttq?.track?.('CompletePayment', {
      value: order.total,
      currency: 'NGN',
    })
  } catch {
    // Non-critical analytics
  }
}
