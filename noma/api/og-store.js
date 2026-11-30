import sharp from 'sharp'

const DEFAULT_SITE_URL = 'https://noma-africa.vercel.app'
const DEFAULT_OG_IMAGE =
  'https://pub-104edba51a2647c881c1c4db7f453fa7.r2.dev/email/og-noma-share.jpg'
const FIRESTORE_BASE =
  'https://firestore.googleapis.com/v1/projects/nokenko-1ab8b/databases/noma/documents'
const MAX_WHATSAPP_OG_BYTES = 260 * 1024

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

function readFsString(fields, key) {
  const field = fields?.[key]
  return typeof field?.stringValue === 'string' ? field.stringValue : ''
}

async function optimizeImage(buf) {
  let out = await sharp(buf)
    .rotate()
    .flatten({ background: '#ffffff' })
    .resize({ width: 1200, height: 630, fit: 'cover' })
    .jpeg({ quality: 78, progressive: true, mozjpeg: true })
    .toBuffer()

  if (out.length > MAX_WHATSAPP_OG_BYTES) {
    out = await sharp(buf)
      .rotate()
      .flatten({ background: '#ffffff' })
      .resize({ width: 800, height: 420, fit: 'cover' })
      .jpeg({ quality: 62, progressive: true, mozjpeg: true })
      .toBuffer()
  }
  return out
}

export default async function handler(req, res) {
  const siteUrl = getRequestOrigin(req)
  const rawSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug || ''
  const slug = String(rawSlug).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')
  const isImageRequest = req.query?.image === '1'

  let fields = null
  if (slug) {
    try {
      const docRes = await fetch(`${FIRESTORE_BASE}/brandStores/${encodeURIComponent(slug)}`)
      if (docRes.ok) {
        const data = await docRes.json()
        fields = data?.fields || null
      }
    } catch {
      // Fallback to default Shop Noma card
    }
  }

  const bannerUrl = fields ? readFsString(fields, 'bannerUrl') || readFsString(fields, 'logoUrl') : ''

  if (isImageRequest) {
    if (bannerUrl && /^https?:\/\//i.test(bannerUrl)) {
      try {
        const imgRes = await fetch(bannerUrl, { redirect: 'follow' })
        if (imgRes.ok) {
          const rawBuf = Buffer.from(await imgRes.arrayBuffer())
          const optimized = await optimizeImage(rawBuf)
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
        // Fallback below
      }
    }
    res.redirect(302, DEFAULT_OG_IMAGE)
    return
  }

  const name = fields ? readFsString(fields, 'name') : ''
  const tagline = fields ? readFsString(fields, 'tagline') || readFsString(fields, 'bio') : ''
  const canonicalUrl = `${siteUrl}/store/${encodeURIComponent(slug)}`
  const title = name
    ? `${name} — Official Brand Store | Shop Noma`
    : 'Official Brand Stores | Shop Noma'
  const desc = tagline
    ? tagline.slice(0, 160)
    : `Shop ${name || 'official Nigerian brands'} on Shop Noma with trusted checkout and nationwide delivery.`
  const ogImage = bannerUrl
    ? `${siteUrl}/api/og-store?slug=${encodeURIComponent(slug)}&image=1`
    : DEFAULT_OG_IMAGE

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Shop Noma" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(desc)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(desc)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
</head>
<body>
  <h1>${escapeHtml(name || 'Shop Noma')}</h1>
  <p>${escapeHtml(desc)}</p>
</body>
</html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
  res.status(200).send(html)
}
