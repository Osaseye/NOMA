import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowCounterClockwise,
  Bank,
  CheckCircle,
  Trash,
  WhatsappLogo,
  XCircle,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { AdminTitle } from '../../components/admin/AdminTitle'
import { brand } from '../../constants/brand'
import { emailService } from '../../services/email/emailService'
import { useAdminStore } from '../../store/adminStore'
import { useRefundStore } from '../../store/refundStore'
import type { RefundRequest, RefundResolution, RefundStatus } from '../../types/commerce'
import { formatNaira } from '../../utils/pricing'

function getResolutionLabel(resolution: RefundResolution): string {
  if (resolution === 'bank_refund') return 'Bank Refund'
  if (resolution === 'replacement') return 'Item Replacement'
  return 'Size Exchange'
}

function buildRefundWhatsAppHref(req: RefundRequest): string {
  const digits = req.customerPhone.replace(/\D/g, '')
  const normalized = digits.startsWith('0') ? `234${digits.slice(1)}` : digits
  const firstName = req.customerName.split(' ')[0] || 'there'
  const label = getResolutionLabel(req.resolution)
  const msg = `Hi ${firstName}, this is Shop Noma Support regarding your ${label} request for Order ${req.orderId}. We have reviewed your request and are ready to coordinate ${
    req.freePickupEligible ? 'your free pickup' : 'pickup / exchange'
  }. When is a convenient time for you?`
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`
}

export const RefundsPage: React.FC = () => {
  const { refunds, updateStatus, deleteRefund } = useRefundStore()
  const { settings } = useAdminStore()
  const [filter, setFilter] = useState<'all' | RefundStatus>('all')
  const [busyId, setBusyId] = useState<string | null>(null)

  const whatsappDigits = settings.whatsappNumber?.replace(/\D/g, '')
  const adminWaUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : brand.whatsapp

  const counts = useMemo(
    () => ({
      all: refunds.length,
      pending: refunds.filter((r) => r.status === 'pending').length,
      approved: refunds.filter((r) => r.status === 'approved').length,
      refunded: refunds.filter((r) => r.status === 'refunded').length,
      declined: refunds.filter((r) => r.status === 'declined').length,
    }),
    [refunds],
  )

  const filtered = useMemo(
    () => (filter === 'all' ? refunds : refunds.filter((r) => r.status === filter)),
    [refunds, filter],
  )

  const handleStatusChange = async (
    req: RefundRequest,
    nextStatus: 'approved' | 'refunded' | 'declined',
  ) => {
    let refundReference: string | undefined
    let adminNote: string | undefined

    if (nextStatus === 'refunded') {
      const refInput = window.prompt(
        `Enter bank transfer reference for Order ${req.orderId} (optional):`,
        req.refundReference || '',
      )
      if (refInput === null) return
      refundReference = refInput.trim() || undefined
    } else if (nextStatus === 'declined') {
      const noteInput = window.prompt(
        `Optional brief reason for declining ${req.orderId} (sent to customer):`,
        '',
      )
      if (noteInput === null) return
      adminNote = noteInput.trim() || undefined
    }

    setBusyId(req.id)
    try {
      await updateStatus(req.id, nextStatus, { refundReference, adminNote })
      await emailService.sendRefundStatusEmail(
        {
          customerName: req.customerName,
          customerEmail: req.customerEmail,
          orderId: req.orderId,
          status: nextStatus,
          resolutionLabel: getResolutionLabel(req.resolution),
          amount: req.orderTotal,
          refundReference,
          adminNote,
        },
        {
          adminEmail: settings.supportEmail || brand.email,
          whatsappUrl: adminWaUrl,
        },
      )
      toast.success(
        nextStatus === 'refunded'
          ? `Marked ${req.orderId} as refunded & notified customer.`
          : nextStatus === 'approved'
            ? `Approved ${req.orderId} & sent confirmation email.`
            : `Updated ${req.orderId} as declined.`,
      )
    } catch (err) {
      console.error('Update refund status error:', err)
      toast.error('Could not update refund status right now.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (req: RefundRequest) => {
    if (!window.confirm(`Delete return/refund request for ${req.orderId}?`)) return
    setBusyId(req.id)
    try {
      await deleteRefund(req.id)
      toast.success(`Deleted request for ${req.orderId}.`)
    } catch {
      toast.error('Could not delete request.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminTitle
        title="Returns & Refunds"
        detail="Review customer size exchanges, replacements, and bank refund requests with 1-click email & WhatsApp updates."
      />

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        {(['all', 'pending', 'approved', 'refunded', 'declined'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filter === tab
                ? 'bg-slate-950 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-950'
            }`}
          >
            <span>{tab}</span>
            <span className="tabular-nums opacity-75">({counts[tab]})</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <ArrowCounterClockwise size={32} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-900">No return or refund requests</p>
          <p className="mt-1 text-xs text-slate-500">
            Customer requests from /returns will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const isBusy = busyId === req.id
            const resLabel = getResolutionLabel(req.resolution)
            return (
              <div
                key={req.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        to={`/admin/orders/${encodeURIComponent(req.orderId)}`}
                        className="text-base font-bold text-slate-950 hover:text-[#1049EB] hover:underline"
                      >
                        Order {req.orderId}
                      </Link>
                      <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800">
                        {resLabel}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                          req.status === 'refunded' || req.status === 'approved'
                            ? 'text-emerald-700'
                            : req.status === 'declined'
                              ? 'text-rose-600'
                              : 'text-[#1049EB]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            req.status === 'refunded' || req.status === 'approved'
                              ? 'bg-emerald-600'
                              : req.status === 'declined'
                                ? 'bg-rose-500'
                                : 'bg-[#FEB719]'
                          }`}
                        />
                        {req.status}
                      </span>
                      <span className="text-xs font-bold tabular-nums text-slate-900">
                        · {formatNaira(req.orderTotal)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">{req.customerName}</span>
                      <span>{req.customerPhone}</span>
                      {req.customerEmail ? <span>{req.customerEmail}</span> : null}
                      {req.freePickupEligible ? (
                        <span className="font-semibold text-[#1049EB]">Free Pickup Eligible</span>
                      ) : null}
                    </div>

                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-900">Items:</strong> {req.itemSummary}
                    </p>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-900">Reason:</strong> {req.reason}
                      {req.requestedSize ? ` · Requested Size: ${req.requestedSize}` : ''}
                    </p>
                    {req.details ? (
                      <p className="text-xs leading-relaxed text-slate-600">{req.details}</p>
                    ) : null}

                    {req.bankName && req.accountNumber ? (
                      <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-[#F4F4F5] px-3.5 py-2 text-xs text-slate-800">
                        <Bank size={15} className="text-[#1049EB]" />
                        <strong>{req.bankName}</strong>
                        <span className="font-mono font-bold">{req.accountNumber}</span>
                        <span>({req.accountName})</span>
                        {req.refundReference ? (
                          <span className="text-emerald-700">· Ref: {req.refundReference}</span>
                        ) : null}
                      </div>
                    ) : null}

                    {req.proofImages && req.proofImages.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        {req.proofImages.map((src, idx) => (
                          <a
                            key={`${req.id}-proof-${idx}`}
                            href={src}
                            target="_blank"
                            rel="noreferrer"
                            className="h-14 w-14 overflow-hidden rounded-lg border border-slate-200"
                          >
                            <img
                              src={src}
                              alt={`Proof ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {/* Admin Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {req.status === 'pending' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(req, 'approved')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1049EB] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0D3EC7] disabled:opacity-60"
                      >
                        <CheckCircle size={15} weight="bold" />
                        <span>Approve</span>
                      </button>
                    ) : null}

                    {req.status !== 'refunded' && req.status !== 'declined' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(req, 'refunded')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                      >
                        <Bank size={15} />
                        <span>
                          {req.resolution === 'bank_refund' ? 'Mark Refund Sent' : 'Mark Completed'}
                        </span>
                      </button>
                    ) : null}

                    <a
                      href={buildRefundWhatsAppHref(req)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-950"
                    >
                      <WhatsappLogo size={15} weight="fill" className="text-emerald-600" />
                      <span>WhatsApp</span>
                    </a>

                    {req.status === 'pending' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(req, 'declined')}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 hover:border-rose-300 hover:text-rose-600 disabled:opacity-60"
                      >
                        <XCircle size={15} />
                        <span>Decline</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(req)}
                      title="Delete request"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 hover:border-rose-300 hover:text-rose-600 disabled:opacity-60"
                    >
                      <Trash size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
