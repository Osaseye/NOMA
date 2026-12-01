import { DownloadSimple, ShareNetwork, SpinnerGap, X } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { Order } from '../../types/commerce'
import { downloadNomaReceipt, generateNomaReceiptBlob } from '../../utils/receiptGenerator'

interface ReceiptPreviewModalProps {
  open: boolean
  order: Order | null
  onClose: () => void
}

export function ReceiptPreviewModal({ open, order, onClose }: ReceiptPreviewModalProps) {
  const [previewState, setPreviewState] = useState<{
    orderId: string
    url: string
  } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open || !order) return
    let active = true
    let createdUrl: string | null = null

    generateNomaReceiptBlob(order)
      .then((blob) => {
        if (!active) return
        createdUrl = URL.createObjectURL(blob)
        setPreviewState({ orderId: order.id, url: createdUrl })
      })
      .catch(() => {
        if (active) toast.error('Could not render receipt preview.')
      })

    return () => {
      active = false
      if (createdUrl) URL.revokeObjectURL(createdUrl)
    }
  }, [open, order])

  const previewUrl = order && previewState?.orderId === order.id ? previewState.url : null
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const handleSave = async (preferShare: boolean) => {
    if (!order || busy) return
    setBusy(true)
    try {
      const mode = await downloadNomaReceipt(order, { preferShare })
      if (mode === 'downloaded') {
        toast.success(`Receipt saved as ShopNoma-Receipt-${order.id}.png`)
      }
    } catch {
      toast.error('Failed to save receipt. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AnimatePresence>
      {open && order ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950">Official Shop Noma Receipt</h2>
                <p className="text-[11px] font-medium text-slate-500">Order {order.id}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close receipt preview"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-950"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            {/* Scrollable High-DPI Receipt Preview */}
            <div className="flex-1 overflow-y-auto bg-slate-100 p-4">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Official Shop Noma Receipt for Order ${order.id}`}
                  className="mx-auto w-full rounded-2xl shadow-sm"
                />
              ) : (
                <div className="flex h-80 flex-col items-center justify-center gap-2 text-slate-400">
                  <SpinnerGap size={26} className="animate-spin text-[#1049EB]" />
                  <span className="text-xs font-medium">Preparing high-res receipt...</span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 border-t border-slate-100 bg-white p-4 sm:flex-row">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSave(false)}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#1049EB] px-5 text-xs font-bold text-white transition-colors hover:bg-[#0D3EC7] disabled:opacity-60"
              >
                {busy ? (
                  <SpinnerGap size={15} className="animate-spin" />
                ) : (
                  <DownloadSimple size={16} weight="bold" />
                )}
                <span>Save Receipt (PNG)</span>
              </button>

              {canNativeShare ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSave(true)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-xs font-bold text-slate-900 transition-colors hover:border-slate-950 disabled:opacity-60"
                >
                  <ShareNetwork size={15} weight="bold" />
                  <span>Share / Photos</span>
                </button>
              ) : null}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
