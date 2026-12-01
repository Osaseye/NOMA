/**
 * Helper to compress image files into small, high-quality Base64 Data URLs (<100KB)
 * as a fail-safe fallback if remote Cloud Storage is unauthorized or unavailable.
 */
export async function compressImageFile(file: File, maxWidth = 800, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = (err) => reject(err)
    reader.onload = (e) => {
      const img = new Image()
      img.onerror = (err) => reject(err)
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width)
          width = maxWidth
        }

        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(e.target?.result as string)
          return
        }

        ctx.drawImage(img, 0, 0, width, height)
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality)
        resolve(compressedDataUrl)
      }
      img.src = e.target?.result as string
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Automatically shrinks oversized multi-megabyte product uploads into crisp WebP
 * (~100-220 KB, max 1400px) before uploading to Cloudflare R2.
 * Leaves SVGs, GIFs, and already-compact images (< 220 KB) untouched.
 */
export async function optimizeUploadFile(
  file: File,
  maxDimension = 1400,
  quality = 0.84,
): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return file
  if (!file.type.startsWith('image/')) return file
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return file
  if (file.size <= 220 * 1024) return file

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      let { width, height } = img
      const largest = Math.max(width, height)
      if (largest > maxDimension) {
        const scale = maxDimension / largest
        width = Math.max(1, Math.round(width * scale))
        height = Math.max(1, Math.round(height * scale))
      }

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(file)
        return
      }

      ctx.drawImage(img, 0, 0, width, height)
      const baseName = file.name.replace(/\.[^/.]+$/, '') || 'upload'

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file)
            return
          }
          const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
          resolve(new File([blob], `${baseName}.${ext}`, { type: blob.type }))
        },
        'image/webp',
        quality,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(file)
    }
    img.src = objectUrl
  })
}
