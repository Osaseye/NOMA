const R2_HOST_MARKER = '.r2.dev/'
const prefetchedUrls = new Set<string>()

/**
 * Routes Cloudflare R2 product images through Noma's Vercel Edge-cached WebP
 * optimizer (`/api/img`), shrinking 4 MB raw uploads down to ~25-40 KB thumbnails
 * cached for 1 year on both the CDN and the user's device.
 */
export function getOptimizedImageUrl(
  url: string | undefined,
  width = 480,
  quality = 78,
): string {
  if (!url) return ''
  const trimmed = url.trim()
  if (!trimmed) return ''

  // In local Vite dev mode, `/api/img` serverless route is not mounted — use direct URL
  if (import.meta.env.DEV) return trimmed

  // Only optimize remote Cloudflare R2 URLs (skip local /images/, data:, or already-optimized URLs)
  if (
    trimmed.startsWith('https://') &&
    trimmed.includes(R2_HOST_MARKER) &&
    !trimmed.startsWith('/api/img')
  ) {
    return `/api/img?url=${encodeURIComponent(trimmed)}&w=${width}&q=${quality}`
  }

  return trimmed
}

/**
 * Quietly warms the browser + PWA Service Worker image cache for upcoming pages
 * so switching pages (Page 1 -> Page 2 -> Page 1) never flashes white.
 */
export function prefetchImages(urls: (string | undefined)[], width = 480, quality = 78): void {
  if (typeof window === 'undefined') return
  for (const raw of urls) {
    if (!raw) continue
    const optimized = getOptimizedImageUrl(raw, width, quality)
    if (!optimized || prefetchedUrls.has(optimized)) continue
    prefetchedUrls.add(optimized)
    const img = new Image()
    img.decoding = 'async'
    img.src = optimized
  }
}
