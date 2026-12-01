import {
  ArrowRight,
  CheckCircle,
  DownloadSimple,
  Package,
  Receipt,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ReceiptPreviewModal } from '../../components/commerce/ReceiptPreviewModal'
import { brand } from '../../constants/brand'
import { orderService } from '../../services/firebase/orderService'
import type { Order } from '../../types/commerce'
import { formatNaira } from '../../utils/pricing'

interface OrderSuccessLocationState {
  order?: Order
}

export function OrderSuccessPage() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const state = (location.state as OrderSuccessLocationState | null) || null
  const stateOrder = state?.order
  const queryId = searchParams.get('id')?.trim() || ''
  const orderId = stateOrder?.id || queryId

  const [fetchedOrder, setFetchedOrder] = useState<Order | null>(null)
  const [receiptOpen, setReceiptOpen] = useState(false)

  // If the customer refreshes the Order Success page, fetch the order by ID so Save Receipt still works
  useEffect(() => {
    if (stateOrder || !orderId) return
    let active = true
    orderService
      .getOrderById(orderId)
      .then((found) => {
        if (active && found) setFetchedOrder(found)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [stateOrder, orderId])

  const savedOrder = stateOrder || fetchedOrder

  const itemCount = savedOrder?.items
    ? savedOrder.items.reduce((sum, item) => sum + item.quantity, 0)
    : 0

  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-white px-4 py-10 sm:py-14">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-lg"
      >
        <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-6 text-center sm:p-10">
          {/* Editorial Order Confirmed Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0.08 }}
            className="mb-3 w-52 sm:w-60"
          >
            <img
              src="/images/order-success-editorial.jpg"
              alt="Order confirmed — thank you for shopping with Shop Noma"
              className="mx-auto h-auto w-full object-contain"
            />
          </motion.div>

          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#1049EB]">
            <CheckCircle size={15} weight="fill" className="text-[#1049EB]" />
            <span>Payment Confirmed</span>
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Thank you for your order!
          </h1>
          <p className="mt-2 max-w-[44ch] text-sm leading-relaxed text-slate-500">
            Your {brand.name} order has been received, confirmed, and queued for our fulfillment team.
          </p>

          {/* Receipt Summary Card */}
          <div className="my-7 w-full space-y-3 rounded-2xl bg-[#F4F4F5] p-5 text-left">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1049EB] shadow-2xs">
                  <Package size={20} weight="regular" />
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Order Reference</span>
                  <span className="text-base font-bold text-slate-900">
                    {orderId || 'Pending Assignment'}
                  </span>
                </div>
              </div>

              {savedOrder ? (
                <button
                  type="button"
                  onClick={() => setReceiptOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-slate-900 shadow-2xs transition-colors hover:bg-slate-950 hover:text-white"
                >
                  <Receipt size={14} weight="bold" />
                  <span>Receipt</span>
                </button>
              ) : null}
            </div>

            {savedOrder ? (
              <div className="grid grid-cols-2 gap-3 border-t border-slate-200/80 pt-3 text-xs">
                <div>
                  <span className="block text-slate-500">Order Total</span>
                  <strong className="text-sm font-bold tabular-nums text-slate-900">
                    {formatNaira(savedOrder.total)}
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-500">Destination</span>
                  <strong className="block truncate font-semibold text-slate-900">
                    {itemCount > 0 ? `${itemCount} items • ` : ''}
                    {savedOrder.deliveryArea || 'Nigeria'}
                  </strong>
                </div>
              </div>
            ) : (
              <p className="border-t border-slate-200/80 pt-3 text-xs leading-relaxed text-slate-500">
                Keep your order reference handy to monitor live dispatch updates from your tracking page.
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex w-full flex-col gap-2.5">
            {savedOrder ? (
              <button
                type="button"
                onClick={() => setReceiptOpen(true)}
                className="flex h-11 items-center justify-center gap-2 rounded-full bg-slate-950 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <DownloadSimple size={17} weight="bold" />
                <span>Save Your Receipt</span>
              </button>
            ) : null}

            <Link
              to={orderId ? `/orders/${encodeURIComponent(orderId)}` : '/orders'}
              className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#1049EB] text-sm font-semibold text-white transition-colors hover:bg-[#0D3EC7]"
            >
              <span>Track Your Order Live</span>
            </Link>

            <Link
              to="/catalog"
              className="flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
            >
              <span>Continue Shopping</span>
              <ArrowRight size={15} weight="bold" />
            </Link>
          </div>
        </div>
      </motion.div>

      <ReceiptPreviewModal
        open={receiptOpen}
        order={savedOrder}
        onClose={() => setReceiptOpen(false)}
      />
    </div>
  )
}
