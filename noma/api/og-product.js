import sharp from 'sharp'

const DEFAULT_SITE_URL = 'https://noma-africa.vercel.app'
const DEFAULT_OG_IMAGE =
  'https://pub-104edba51a2647c881c1c4db7f453fa7.r2.dev/email/og-noma-share.jpg'
const FIRESTORE_BASE =
  'https://firestore.googleapis.com/v1/projects/nokenko-1ab8b/databases/noma/documents'
const MAX_WHATSAPP_OG_BYTES = 260 * 1024 // Stay safely below WhatsApp's 300 KB limit

async function optimizeForWhatsAppOg(inputBuffer) {
  let out = await sharp(inputBuffer)
    .rotate()
    .flatten({ background: '#ffffff' })
    .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 78, progressive: true, mozjpeg: true })
    .toBuffer()

  if (out.length > MAX_WHATSAPP_OG_BYTES) {
    out = await sharp(inputBuffer)
      .rotate()
      .flatten({ background: '#ffffff' })
      .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 62, progressive: true, mozjpeg: true })
      .toBuffer()
  }

  return out
}

function getRequestOrigin(req) {
  const rawHost = req.headers?.['x-forwarded-host'] || req.headers?.host || ''
  const host = String(Array.isArray(rawHost) ? rawHost[0] : rawHost)
    .split(',')[0]
    .trim()
  if (!host) return DEFAULT_SITE_URL
  const rawProto = req.headers?.['x-forwarded-proto'] || 'https'
  const proto = String(Array.isArray(rawProto) ? rawProto[0] : rawProto)
    .split(',')[0]
    .trim() || 'https'
  return `${proto}://${host}`
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatNaira(amount) {
  const num = Number(amount) || 0
  return `₦${Math.round(num).toLocaleString('en-NG')}`
}

function readFsString(fields, key) {
  const field = fields?.[key]
  if (!field) return ''
  return typeof field.stringValue === 'string' ? field.stringValue : ''
}

function readFsNumber(fields, key) {
  const field = fields?.[key]
  if (!field) return 0
  if (typeof field.integerValue === 'string' || typeof field.integerValue === 'number') {
    return Number(field.integerValue) || 0
  }
  if (typeof field.doubleValue === 'number') {
    return field.doubleValue
  }
  return 0
}

function readFsCandidateImages(fields) {
  const candidates = []
  const primary = readFsString(fields, 'image')
  if (primary && !primary.includes('unsplash.com')) {
    candidates.push(primary)
  }
  const arr = fields?.images?.arrayValue?.values
  if (Array.isArray(arr)) {
    for (const entry of arr) {
      const url = entry?.stringValue
      if (url && !url.includes('unsplash.com') && !candidates.includes(url)) {
        candidates.push(url)
      }
    }
  }
  return candidates
}

function parseDataImageUri(uri) {
  if (typeof uri !== 'string' || !uri.startsWith('data:image/')) return null
  const match = uri.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s)
  if (!match) return null
  return {
    mimeType: match[1].toLowerCase(),
    base64: match[2],
  }
}

function toAbsoluteHttpUrl(url, siteUrl = DEFAULT_SITE_URL) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('data:')) return ''
  return `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`
}

async function resolveOgImage(fields, productSlugOrId, siteUrl) {
  const candidates = readFsCandidateImages(fields)
  if (candidates.length > 0) {
    // Always route product previews through our edge-cached Sharp JPEG optimizer (< 260 KB)
    // so WhatsApp (300 KB hard limit), iMessage, Snapchat, X, and Facebook all render crisp previews.
    return {
      url: `${siteUrl}/api/og-product?slug=${encodeURIComponent(productSlugOrId)}&image=1`,
      contentType: 'image/jpeg',
    }
  }

  return { url: DEFAULT_OG_IMAGE, contentType: 'image/jpeg' }
}

function normalizeSlugInput(raw) {
  let decoded = String(raw || '')
  try {
    decoded = decodeURIComponent(decoded)
  } catch {
    // Keep raw string if malformed percent-encoding
  }
  return decoded.trim().replace(/^\/+|\/+$/g, '')
}

async function queryFirestoreBySlug(slugValue) {
  const queryRes = await fetch(`${FIRESTORE_BASE}:runQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'products' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'slug' },
            op: 'EQUAL',
            value: { stringValue: slugValue },
          },
        },
        limit: 1,
      },
    }),
  })
  if (!queryRes.ok) return null
  const rows = await queryRes.json()
  const doc = Array.isArray(rows) ? rows.find((r) => r && r.document)?.document : null
  if (doc?.fields) {
    return { id: doc.name.split('/').pop(), fields: doc.fields }
  }
  return null
}

async function fetchProductBySlugOrId(slugOrId) {
  const clean = normalizeSlugInput(slugOrId)
  if (!clean) return null

  // 1. Try querying by `slug` field (exact, then lowercased if different)
  const slugCandidates = [clean]
  const lower = clean.toLowerCase()
  if (lower !== clean) slugCandidates.push(lower)

  for (const candidate of slugCandidates) {
    try {
      const hit = await queryFirestoreBySlug(candidate)
      if (hit) return hit
    } catch {
      // Fall through
    }
  }

  // 2. Fallback: direct document lookup by ID
  try {
    const docRes = await fetch(
      `${FIRESTORE_BASE}/products/${encodeURIComponent(clean)}`,
      { method: 'GET' },
    )
    if (docRes.ok) {
      const doc = await docRes.json()
      if (doc?.fields) {
        return { id: clean, fields: doc.fields }
      }
    }
  } catch {
    // Fall through
  }

  // 3. Fallback: scan catalog for case-insensitive or trailing-hyphen slug matches
  try {
    const listRes = await fetch(`${FIRESTORE_BASE}/products?pageSize=100`, { method: 'GET' })
    if (listRes.ok) {
      const data = await listRes.json()
      const docs = Array.isArray(data?.documents) ? data.documents : []
      const trimmedLower = lower.replace(/-+$/, '')
      for (const doc of docs) {
        if (!doc?.fields) continue
        const docId = doc.name.split('/').pop()
        const docSlug = readFsString(doc.fields, 'slug').toLowerCase()
        if (
          docId.toLowerCase() === lower ||
          docSlug === lower ||
          (trimmedLower && docSlug.replace(/-+$/, '') === trimmedLower)
        ) {
          return { id: docId, fields: doc.fields }
        }
      }
    }
  } catch {
    // Ignore
  }

  return null
}

export default async function handler(req, res) {
  const siteUrl = getRequestOrigin(req)
  const rawSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug || ''
  const slug = normalizeSlugInput(rawSlug)
  const isImageRequest = req.query?.image === '1' || req.query?.mode === 'image'

  const found = await fetchProductBySlugOrId(slug)
  const fields = found?.fields || null

  // Edge-cached WhatsApp-safe (< 260 KB) JPEG optimizer for ALL product images (R2 PNGs + legacy base64)
  if (isImageRequest) {
    if (fields) {
      const candidates = readFsCandidateImages(fields)
      for (const raw of candidates) {
        try {
          let rawBuffer = null
          const parsed = parseDataImageUri(raw)
          if (parsed) {
            rawBuffer = Buffer.from(parsed.base64, 'base64')
          } else {
            const absUrl = toAbsoluteHttpUrl(raw, siteUrl)
            if (absUrl) {
              const controller = new AbortController()
              const timer = setTimeout(() => controller.abort(), 6000)
              try {
                const imgRes = await fetch(absUrl, { redirect: 'follow', signal: controller.signal })
                if (imgRes.ok) {
                  rawBuffer = Buffer.from(await imgRes.arrayBuffer())
                }
              } finally {
                clearTimeout(timer)
              }
            }
          }

          if (rawBuffer && rawBuffer.length > 0) {
            const optimized = await optimizeForWhatsAppOg(rawBuffer)
            res.setHeader('Content-Type', 'image/jpeg')
            res.setHeader('Content-Length', String(optimized.length))
            res.setHeader(
              'Cache-Control',
              'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
            )
            res.status(200).send(optimized)
            return
          }
        } catch {
          // Try next candidate image
        }
      }
    }
    res.redirect(302, DEFAULT_OG_IMAGE)
    return
  }

  const name = fields ? readFsString(fields, 'name') : ''
  const brand = fields ? readFsString(fields, 'brand') || 'Shop Noma' : 'Shop Noma'
  const finalPrice = fields ? readFsNumber(fields, 'finalPrice') : 0
  const stockQty = fields ? readFsNumber(fields, 'stockQty') : 0
  const rawDesc = fields ? readFsString(fields, 'description') : ''
  const productSlug = fields ? readFsString(fields, 'slug') || found.id : slug

  const resolvedImage = fields
    ? await resolveOgImage(fields, productSlug || found.id, siteUrl)
    : { url: DEFAULT_OG_IMAGE, contentType: 'image/jpeg' }
  const productImage = resolvedImage.url
  const productImageType = resolvedImage.contentType

  const canonicalUrl = `${siteUrl}/product/${encodeURIComponent(productSlug || slug)}`
  const title = name
    ? `${name} — ${formatNaira(finalPrice)} | Shop Noma`
    : 'Shop Noma | Everyday Living, Delivered Across Nigeria'

  const cleanDesc = rawDesc
    ? rawDesc.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 160)
    : name
      ? `Buy ${name} for ${formatNaira(finalPrice)} on Shop Noma with fast nationwide delivery across Nigeria.`
      : 'Shop fashion, footwear, home appliances, kitchen & tech across Nigeria on Shop Noma.'

  const jsonLd = name
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name,
        image: [productImage],
        description: cleanDesc,
        brand: {
          '@type': 'Brand',
          name: brand,
        },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'NGN',
          price: String(finalPrice),
          availability:
            stockQty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
      }
    : null

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="title" content="${escapeHtml(title)}" />
  <meta name="description" content="${escapeHtml(cleanDesc)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

  <meta property="og:type" content="${name ? 'product' : 'website'}" />
  <meta property="og:site_name" content="Shop Noma" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(cleanDesc)}" />
  <meta property="og:image" content="${escapeHtml(productImage)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(productImage)}" />
  <meta property="og:image:type" content="${escapeHtml(productImageType || 'image/jpeg')}" />
  <meta property="og:image:width" content="800" />
  <meta property="og:image:height" content="800" />
  <meta property="og:image:alt" content="${escapeHtml(name || 'Shop Noma')}" />
  <meta property="og:locale" content="en_NG" />
  ${
    name
      ? `<meta property="product:price:amount" content="${escapeHtml(String(finalPrice))}" />
  <meta property="product:price:currency" content="NGN" />`
      : ''
  }

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(cleanDesc)}" />
  <meta name="twitter:image" content="${escapeHtml(productImage)}" />
  ${
    jsonLd
      ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
      : ''
  }
</head>
<body>
  <main style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:40px auto;padding:0 16px;">
    <h1>${escapeHtml(name || 'Shop Noma')}</h1>
    <p>${escapeHtml(cleanDesc)}</p>
    <p><a href="${escapeHtml(canonicalUrl)}">View on Shop Noma</a></p>
  </main>
</body>
</html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
  res.status(200).send(html)
}
