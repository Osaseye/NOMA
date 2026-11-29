import type { Category } from '../../types/commerce'

export class GeminiAllKeysExhaustedError extends Error {
  keysTriedCount: number
  constructor(message: string, keysTriedCount = 0) {
    super(message)
    this.name = 'GeminiAllKeysExhaustedError'
    this.keysTriedCount = keysTriedCount
  }
}

export interface GeminiProductStudioResult {
  name: string
  brand: string
  category: string
  subCategory?: string
  description: string
  keyFeatures: string[]
  whatsInTheBox: string[]
  badge: string
  qualityStatus?: string
  usedKeyLabel?: string
  usedModel?: string
}

function fileToBase64(file: File | Blob): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      const commaIdx = result.indexOf(',')
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result
      resolve({ base64, mimeType: file.type || 'image/jpeg' })
    }
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.readAsDataURL(file)
  })
}

function normalizeLookup(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function resolveMatchedSubCategory(
  rawSub: string | undefined,
  categoryObj: Category | undefined,
  productName?: string,
): string {
  const subs = categoryObj?.subcategories || []
  if (subs.length === 0) return ''

  const cleanRaw = (rawSub || '').trim()
  if (cleanRaw) {
    const rawNorm = normalizeLookup(cleanRaw)
    // 1. Exact id or exact label match
    const exact = subs.find(
      (s) =>
        s.id.toLowerCase() === cleanRaw.toLowerCase() ||
        s.label.toLowerCase() === cleanRaw.toLowerCase() ||
        normalizeLookup(s.label) === rawNorm,
    )
    if (exact) return exact.label

    // 2. Partial / singular-plural match against subcategory labels
    const rawSingular = rawNorm.endsWith('s') && rawNorm.length > 3 ? rawNorm.slice(0, -1) : rawNorm
    const fuzzy = subs.find((s) => {
      const labelNorm = normalizeLookup(s.label)
      const labelSingular =
        labelNorm.endsWith('s') && labelNorm.length > 3 ? labelNorm.slice(0, -1) : labelNorm
      return (
        labelNorm.includes(rawNorm) ||
        rawNorm.includes(labelNorm) ||
        labelSingular === rawSingular ||
        labelNorm.includes(rawSingular)
      )
    })
    if (fuzzy) return fuzzy.label
  }

  // 3. Fallback: check if the generated product name explicitly mentions a subcategory
  if (productName) {
    const nameNorm = normalizeLookup(productName)
    const fromName = subs.find((s) => {
      const labelNorm = normalizeLookup(s.label)
      const singular =
        labelNorm.endsWith('s') && labelNorm.length > 3 ? labelNorm.slice(0, -1) : labelNorm
      return (
        (labelNorm.length >= 3 && nameNorm.includes(labelNorm)) ||
        (singular.length >= 3 && nameNorm.includes(singular))
      )
    })
    if (fromName) return fromName.label
  }

  return ''
}

/**
 * Scans the uploaded product photo with Gemini 3.5 Flash (via noma-r2-api 4-key smart shuffle)
 * and generates clean, commercial product title, brand, category, exact subcategory, description,
 * key features, and box contents — without altering or cropping the photo.
 */
export async function runGeminiProductStudio({
  file,
  adminNotes,
  categories,
  apiKey,
  extraApiKeys = [],
}: {
  file: File
  adminNotes?: string
  categories: Category[]
  apiKey?: string
  extraApiKeys?: string[]
}): Promise<GeminiProductStudioResult> {
  const categoryListText = categories
    .map((c) => {
      const uniqueSubLabels = Array.from(
        new Set((c.subcategories || []).map((s) => s.label.trim()).filter(Boolean)),
      )
      return `${c.id} ("${c.label}"${
        uniqueSubLabels.length > 0 ? ` -> subcategories: [${uniqueSubLabels.join(', ')}]` : ''
      })`
    })
    .join('; ')

  const combinedExtraKeys = [
    ...(apiKey ? [apiKey.trim()] : []),
    ...extraApiKeys.map((k) => k.trim()).filter(Boolean),
  ].filter(Boolean)

  const promptText = `You are Noma Marketplace's senior product merchandiser in Nigeria.
Look carefully at this product photo${adminNotes ? ` and the admin's notes: "${adminNotes}"` : ''}.
Write clean, commercial, ready-to-publish product details for our Nigerian retail & wholesale store.
Available store categories and their exact subcategories:
${categoryListText || 'clothing, kitchen, electronics, appliances, phones, general'}.

IMPORTANT RULES:
- Pick the single best matching "category" id from the list above.
- You MUST also pick the single best matching "subCategory" using the EXACT subcategory name from that category's subcategories list (if that category has subcategories). Only return "" if the category has no subcategories at all.
- If no clear brand logo or name is visible, set "brand" to "Noma Select".
- Choose an appropriate merchandising "badge" based on the product type (e.g. "New Arrival", "Best Seller", "Retail & Bulk", "Popular Pick", "Everyday Essential").

Return ONLY a valid JSON object (no markdown fences) with these exact fields:
{
  "qualityStatus": "Short 1-sentence note confirming what product is shown",
  "name": "Clean, commercial product title",
  "brand": "Detected brand or 'Noma Select'",
  "category": "Exact category id from the available store categories",
  "subCategory": "Exact subcategory label from the chosen category's subcategories list",
  "description": "Detailed, engaging 2-paragraph product write-up covering materials, build quality, everyday use in Nigeria, and retail or wholesale bulk availability.",
  "keyFeatures": ["Feature 1", "Feature 2", "Feature 3", "Feature 4", "Feature 5"],
  "whatsInTheBox": ["1 x Main Product", "Protective Packaging"],
  "badge": "Short merchandising badge like 'New Arrival', 'Best Seller', or 'Retail & Bulk'"
}`

  const { base64, mimeType } = await fileToBase64(file)

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (combinedExtraKeys.length > 0) {
    headers['X-Gemini-Api-Keys'] = combinedExtraKeys.join(',')
  }

  const workerRes = await fetch(
    'https://noma-r2-api.inventra.workers.dev/api/ai/product-studio',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        imageBase64: base64,
        mimeType,
        adminNotes: adminNotes || '',
        prompt: promptText,
      }),
    }
  )

  const payload = (await workerRes.json().catch(() => null)) as {
    error?: string
    allKeysExhausted?: boolean
    keysTriedCount?: number
    copy?: Partial<GeminiProductStudioResult>
    usedKeyLabel?: string
    usedModel?: string
  } | null

  if (!workerRes.ok || !payload) {
    const errMsg =
      payload?.error ||
      `Gemini scan failed (HTTP ${workerRes.status}). Check your API keys in Admin → Settings.`
    if (payload?.allKeysExhausted || workerRes.status === 502 || workerRes.status === 503) {
      throw new GeminiAllKeysExhaustedError(errMsg, payload?.keysTriedCount || 0)
    }
    throw new Error(errMsg)
  }

  const parsedCopy = payload.copy || {}
  const defaultCat = categories[0]?.id || 'general'
  const matchedCatObj =
    categories.find(
      (c) =>
        c.id.toLowerCase() === String(parsedCopy.category || '').toLowerCase() ||
        c.label.toLowerCase() === String(parsedCopy.category || '').toLowerCase(),
    ) || categories[0]
  const matchedCat = matchedCatObj?.id || defaultCat
  const matchedSub = resolveMatchedSubCategory(
    parsedCopy.subCategory,
    matchedCatObj,
    parsedCopy.name,
  )

  return {
    name: parsedCopy.name || '',
    brand: parsedCopy.brand || 'Noma Select',
    category: matchedCat,
    subCategory: matchedSub,
    description: parsedCopy.description || '',
    keyFeatures: Array.isArray(parsedCopy.keyFeatures) ? parsedCopy.keyFeatures : [],
    whatsInTheBox: Array.isArray(parsedCopy.whatsInTheBox) ? parsedCopy.whatsInTheBox : [],
    badge: parsedCopy.badge || 'New Arrival',
    qualityStatus: parsedCopy.qualityStatus,
    usedKeyLabel: payload.usedKeyLabel,
    usedModel: payload.usedModel,
  }
}
