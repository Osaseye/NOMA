const SITE_URL = 'https://shopnoma.com.ng'
const FIRESTORE_BASE =
  'https://firestore.googleapis.com/v1/projects/nokenko-1ab8b/databases/noma/documents'

async function fetchCollection(col) {
  const docs = []
  let pageToken = ''
  do {
    const url =
      `${FIRESTORE_BASE}/${col}?pageSize=200` +
      (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '')
    const res = await fetch(url)
    if (!res.ok) break
    const data = await res.json()
    if (Array.isArray(data.documents)) docs.push(...data.documents)
    pageToken = data.nextPageToken || ''
  } while (pageToken)
  return docs
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export default async function handler(_req, res) {
  try {
    const [categories, products, brandStores] = await Promise.all([
      fetchCollection('categories'),
      fetchCollection('products'),
      fetchCollection('brandStores'),
    ])

    const staticPaths = [
      { loc: '/', priority: '1.0', changefreq: 'daily' },
      { loc: '/catalog', priority: '0.9', changefreq: 'daily' },
      { loc: '/about', priority: '0.7', changefreq: 'monthly' },
      { loc: '/how-it-works', priority: '0.8', changefreq: 'monthly' },
      { loc: '/sell', priority: '0.8', changefreq: 'monthly' },
      { loc: '/help', priority: '0.6', changefreq: 'monthly' },
      { loc: '/returns', priority: '0.6', changefreq: 'monthly' },
    ]

    const urls = []

    for (const p of staticPaths) {
      urls.push(
        `  <url>\n    <loc>${SITE_URL}${p.loc}</loc>\n    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`,
      )
    }

    for (const doc of categories) {
      const id = doc.name?.split('/').pop()
      if (!id) continue
      urls.push(
        `  <url>\n    <loc>${SITE_URL}/category/${escapeXml(encodeURIComponent(id))}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>`,
      )
    }

    for (const doc of brandStores) {
      const slug = doc.name?.split('/').pop()
      const status = doc.fields?.status?.stringValue
      if (!slug || status !== 'live') continue
      urls.push(
        `  <url>\n    <loc>${SITE_URL}/store/${escapeXml(encodeURIComponent(slug))}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>`,
      )
    }

    for (const doc of products) {
      const id = doc.name?.split('/').pop()
      const slug = doc.fields?.slug?.stringValue || id
      if (!slug) continue
      urls.push(
        `  <url>\n    <loc>${SITE_URL}/product/${escapeXml(encodeURIComponent(slug))}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.75</priority>\n  </url>`,
      )
    }

    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls.join('\n') +
      `\n</urlset>`

    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
    res.status(200).send(xml)
  } catch (err) {
    console.error('[sitemap.xml] error:', err)
    res.status(500).send('Failed to generate sitemap')
  }
}
