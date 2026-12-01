import sharp from 'sharp'

const ALLOWED_HOST_SUFFIXES = ['.r2.dev', '.workers.dev']
const ALLOWED_EXACT_HOSTS = new Set([
  'pub-104edba51a2647c881c1c4db7f453fa7.r2.dev',
  'noma-r2-api.inventra.workers.dev',
  'noma-africa.vercel.app',
  'shopnoma.com.ng',
])

function isAllowedImageUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    if (ALLOWED_EXACT_HOSTS.has(host)) return true
    return ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  } catch {
    return false
  }
}

export default async function handler(req, res) {
  try {
    const rawUrl = Array.isArray(req.query?.url) ? req.query.url[0] : req.query?.url
    if (!rawUrl || typeof rawUrl !== 'string' || !isAllowedImageUrl(rawUrl)) {
      res.status(400).json({ error: 'Invalid or disallowed image URL' })
      return
    }

    const rawW = Number(Array.isArray(req.query?.w) ? req.query.w[0] : req.query?.w)
    const width = Number.isFinite(rawW) ? Math.min(1200, Math.max(120, Math.round(rawW))) : 480

    const rawQ = Number(Array.isArray(req.query?.q) ? req.query.q[0] : req.query?.q)
    const quality = Number.isFinite(rawQ) ? Math.min(92, Math.max(45, Math.round(rawQ))) : 78

    const upstream = await fetch(rawUrl, {
      headers: { Accept: 'image/*' },
    })

    if (!upstream.ok) {
      res.status(upstream.status).end()
      return
    }

    const inputBuffer = Buffer.from(await upstream.arrayBuffer())
    const acceptHeader = String(req.headers?.accept || '').toLowerCase()
    const supportsWebp = acceptHeader.includes('image/webp') || !acceptHeader

    let outputBuffer
    let contentType

    if (supportsWebp) {
      outputBuffer = await sharp(inputBuffer)
        .rotate()
        .resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
        .webp({ quality, effort: 4 })
        .toBuffer()
      contentType = 'image/webp'
    } else {
      outputBuffer = await sharp(inputBuffer)
        .rotate()
        .flatten({ background: '#ffffff' })
        .resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality, progressive: true, mozjpeg: true })
        .toBuffer()
      contentType = 'image/jpeg'
    }

    res.setHeader('Content-Type', contentType)
    res.setHeader(
      'Cache-Control',
      'public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=86400, immutable',
    )
    res.setHeader('Vary', 'Accept')
    res.status(200).send(outputBuffer)
  } catch (err) {
    console.error('[/api/img] optimization error:', err)
    // Safe redirect fallback to original R2 image if sharp fails on an unusual format
    const rawUrl = Array.isArray(req.query?.url) ? req.query.url[0] : req.query?.url
    if (rawUrl && isAllowedImageUrl(rawUrl)) {
      res.redirect(302, rawUrl)
      return
    }
    res.status(500).end()
  }
}
