import { brand } from '../constants/brand'
import type { Order } from '../types/commerce'
import { formatNaira } from './pricing'

function formatReceiptDate(iso?: string): string {
  const date = iso ? new Date(iso) : new Date()
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString('en-NG', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  return date.toLocaleString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.trim().split(/\s+/)
  if (words.length === 0) return ['']
  const lines: string[] = []
  let current = words[0]

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      lines.push(current)
      current = words[i]
      if (lines.length === maxLines - 1) {
        // Fit remaining words into last line with ellipsis if needed
        const rest = words.slice(i).join(' ')
        let clipped = rest
        while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1)
        }
        lines.push(clipped === rest ? rest : `${clipped.trim()}…`)
        return lines
      }
    }
  }
  lines.push(current)
  return lines
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/**
 * Renders a crisp 2x Retina Official Shop Noma Digital Receipt PNG (900px logical width,
 * 1800px output width) designed for saving directly to iPhone/Android photo libraries
 * and sharing on WhatsApp.
 */
export async function generateNomaReceiptBlob(order: Order): Promise<Blob> {
  const scale = 2
  const W = 900
  const padX = 56
  const cardX = 36
  const cardY = 36
  const cardW = W - cardX * 2
  const innerX = cardX + padX
  const innerW = cardW - padX * 2

  const items = order.items && order.items.length > 0 ? order.items : []
  const itemRowHeight = 68
  const itemsBlockHeight = items.length > 0 ? items.length * itemRowHeight + 56 : 70

  // Dynamic height so receipt expands gracefully for multi-item orders
  const H = Math.max(1080, 760 + itemsBlockHeight + 210)
  const cardH = H - cardY * 2

  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = H * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Unable to initialize receipt renderer.')
  }
  ctx.scale(scale, scale)

  // Soft studio backdrop
  ctx.fillStyle = '#F1F5F9'
  ctx.fillRect(0, 0, W, H)

  // Subtle card shadow
  ctx.save()
  ctx.shadowColor = 'rgba(15, 23, 42, 0.08)'
  ctx.shadowBlur = 32
  ctx.shadowOffsetY = 12
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.restore()

  // Clip inside receipt card
  ctx.save()
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28)
  ctx.clip()

  // Signature Top Dual-Tone Hairline Bar (Noma Blue + Noma Gold)
  ctx.fillStyle = '#1049EB'
  ctx.fillRect(cardX, cardY, cardW * 0.72, 8)
  ctx.fillStyle = '#FEB719'
  ctx.fillRect(cardX + cardW * 0.72, cardY, cardW * 0.28, 8)

  // Header Section: Logo + Official Label + Paid Pill
  let cursorY = cardY + 56
  const logoImg = await loadImage('/logo.PNG')
  if (logoImg && logoImg.naturalWidth > 0) {
    const logoH = 42
    const logoW = Math.min(180, (logoImg.naturalWidth / logoImg.naturalHeight) * logoH)
    ctx.drawImage(logoImg, innerX, cursorY - 6, logoW, logoH)
  } else {
    ctx.fillStyle = '#0F172A'
    ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('SHOP NOMA', innerX, cursorY + 24)
  }

  // Right-side "PAID & VERIFIED" pill
  const pillText = order.status === 'cancelled' ? 'CANCELLED' : 'PAID & VERIFIED'
  ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif'
  const pillW = ctx.measureText(pillText).width + 40
  const pillH = 34
  const pillX = innerX + innerW - pillW
  const pillY = cursorY - 2
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 17)
  ctx.fillStyle = order.status === 'cancelled' ? '#FEF2F2' : '#ECFDF5'
  ctx.fill()
  ctx.strokeStyle = order.status === 'cancelled' ? '#FECACA' : '#A7F3D0'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = order.status === 'cancelled' ? '#DC2626' : '#059669'
  ctx.beginPath()
  ctx.arc(pillX + 16, pillY + pillH / 2, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillText(pillText, pillX + 27, pillY + 22)

  // Subtitle under logo
  cursorY += 54
  ctx.fillStyle = '#64748B'
  ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(`OFFICIAL DIGITAL RECEIPT  •  ${brand.legalEntity.toUpperCase()}`, innerX, cursorY)

  // Hero Amount Box
  cursorY += 32
  const heroBoxH = 148
  drawRoundedRect(ctx, innerX, cursorY, innerW, heroBoxH, 20)
  ctx.fillStyle = '#F8FAFC'
  ctx.fill()
  ctx.strokeStyle = '#E2E8F0'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#64748B'
  ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('TOTAL AMOUNT PAID', W / 2, cursorY + 38)

  ctx.fillStyle = '#0F172A'
  ctx.font = '800 48px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(formatNaira(order.total), W / 2, cursorY + 96)

  ctx.fillStyle = '#1049EB'
  ctx.font = '700 15px "JetBrains Mono", monospace'
  ctx.fillText(`ORDER REF: ${order.id}`, W / 2, cursorY + 128)
  ctx.textAlign = 'left'

  // Classic Perforated Ticket Divider
  cursorY += heroBoxH + 34
  ctx.save()
  ctx.setLineDash([6, 6])
  ctx.strokeStyle = '#CBD5E1'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cardX + 18, cursorY)
  ctx.lineTo(cardX + cardW - 18, cursorY)
  ctx.stroke()
  ctx.restore()

  // Left & Right ticket notches
  ctx.fillStyle = '#F1F5F9'
  ctx.beginPath()
  ctx.arc(cardX, cursorY, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cardX + cardW, cursorY, 16, 0, Math.PI * 2)
  ctx.fill()

  // Order & Customer Metadata (2-column grid)
  cursorY += 36
  const colW = (innerW - 28) / 2
  const metaPairs: [string, string, string, string][] = [
    [
      'CUSTOMER',
      order.customer || 'Valued Customer',
      'DATE & TIME',
      formatReceiptDate(order.createdAt),
    ],
    [
      'PHONE / CONTACT',
      order.phone || order.email || '—',
      'PAYMENT METHOD',
      order.paymentMethod || 'Kora Bank Transfer / Card',
    ],
    [
      'DELIVERY DESTINATION',
      [order.address, order.deliveryArea || order.state || 'Nigeria'].filter(Boolean).join(', '),
      'PAYMENT REFERENCE',
      order.paymentRef || order.id,
    ],
  ]

  for (const [l1, v1, l2, v2] of metaPairs) {
    ctx.fillStyle = '#94A3B8'
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText(l1, innerX, cursorY)
    ctx.fillText(l2, innerX + colW + 28, cursorY)

    ctx.fillStyle = '#0F172A'
    ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif'
    const leftLines = wrapText(ctx, v1, colW, 2)
    const rightLines = wrapText(ctx, v2, colW, 2)
    leftLines.forEach((line, i) => ctx.fillText(line, innerX, cursorY + 22 + i * 20))
    rightLines.forEach((line, i) =>
      ctx.fillText(line, innerX + colW + 28, cursorY + 22 + i * 20),
    )

    cursorY += Math.max(leftLines.length, rightLines.length) > 1 ? 68 : 54
  }

  // Hairline divider before Items
  cursorY += 6
  ctx.strokeStyle = '#E2E8F0'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(innerX, cursorY)
  ctx.lineTo(innerX + innerW, cursorY)
  ctx.stroke()

  // Items Table Header
  cursorY += 28
  ctx.fillStyle = '#64748B'
  ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('ITEMS ORDERED', innerX, cursorY)
  ctx.textAlign = 'right'
  ctx.fillText('AMOUNT', innerX + innerW, cursorY)
  ctx.textAlign = 'left'

  cursorY += 18

  if (items.length === 0) {
    cursorY += 24
    ctx.fillStyle = '#475569'
    ctx.font = '500 15px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('Verified Shop Noma Order Package', innerX, cursorY)
    cursorY += 32
  } else {
    for (const item of items) {
      cursorY += 28
      ctx.fillStyle = '#0F172A'
      ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif'
      const titleLines = wrapText(ctx, item.name, innerW - 170, 1)
      ctx.fillText(titleLines[0], innerX, cursorY)

      // Line Total on right
      ctx.textAlign = 'right'
      ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif'
      ctx.fillText(formatNaira(item.unitPrice * item.quantity), innerX + innerW, cursorY)
      ctx.textAlign = 'left'

      // Subtitle (qty x unit price + size)
      ctx.fillStyle = '#64748B'
      ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif'
      const meta = [
        `Qty: ${item.quantity} × ${formatNaira(item.unitPrice)}`,
        item.size ? `Size: ${item.size}` : null,
      ]
        .filter(Boolean)
        .join('  •  ')
      ctx.fillText(meta, innerX, cursorY + 22)

      cursorY += 40
      ctx.strokeStyle = '#F1F5F9'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(innerX, cursorY)
      ctx.lineTo(innerX + innerW, cursorY)
      ctx.stroke()
    }
  }

  // Totals Breakdown
  const subtotal = Math.max(0, order.total - (order.deliveryFee || 0))
  cursorY += 32

  ctx.fillStyle = '#64748B'
  ctx.font = '500 15px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('Items Subtotal', innerX, cursorY)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#0F172A'
  ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(formatNaira(subtotal), innerX + innerW, cursorY)
  ctx.textAlign = 'left'

  cursorY += 30
  ctx.fillStyle = '#64748B'
  ctx.font = '500 15px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('Nationwide Delivery Fee', innerX, cursorY)
  ctx.textAlign = 'right'
  ctx.fillStyle = order.deliveryFee > 0 ? '#0F172A' : '#059669'
  ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(order.deliveryFee > 0 ? formatNaira(order.deliveryFee) : 'FREE', innerX + innerW, cursorY)
  ctx.textAlign = 'left'

  cursorY += 22
  ctx.strokeStyle = '#E2E8F0'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(innerX, cursorY)
  ctx.lineTo(innerX + innerW, cursorY)
  ctx.stroke()

  cursorY += 38
  ctx.fillStyle = '#0F172A'
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('Total Paid', innerX, cursorY)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#1049EB'
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(formatNaira(order.total), innerX + innerW, cursorY)
  ctx.textAlign = 'left'

  // Verification Footer Band at Bottom of Card
  const footerH = 104
  const footerY = cardY + cardH - footerH
  ctx.fillStyle = '#0F172A'
  ctx.fillRect(cardX, footerY, cardW, footerH)

  ctx.fillStyle = '#FEB719'
  ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('VERIFIED BY SHOP NOMA', innerX, footerY + 38)

  ctx.fillStyle = '#E2E8F0'
  ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(
    `Track live: shopnoma.com.ng/orders/${order.id}  •  Support: ${brand.supportEmail}`,
    innerX,
    footerY + 64,
  )

  ctx.fillStyle = '#94A3B8'
  ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(
    'Thank you for shopping with Shop Noma. Keep this receipt for returns, exchanges & warranty.',
    innerX,
    footerY + 84,
  )

  ctx.restore()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Failed to export receipt image.'))
      },
      'image/png',
      1,
    )
  })
}

/**
 * Saves the Official Shop Noma Receipt PNG to the user's phone/computer,
 * or opens the native Share / Save-to-Photos sheet when requested on mobile.
 */
export async function downloadNomaReceipt(
  order: Order,
  options?: { preferShare?: boolean },
): Promise<'shared' | 'downloaded'> {
  const blob = await generateNomaReceiptBlob(order)
  const fileName = `ShopNoma-Receipt-${order.id}.png`
  const file = new File([blob], fileName, { type: 'image/png' })

  if (
    options?.preferShare &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `Shop Noma Receipt — ${order.id}`,
        text: `Official Shop Noma payment receipt for Order ${order.id} (${formatNaira(order.total)}).`,
        files: [file],
      })
      return 'shared'
    } catch (err) {
      // If user dismissed share sheet, fall through gracefully without error
      if ((err as Error)?.name === 'AbortError') {
        return 'shared'
      }
    }
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}
