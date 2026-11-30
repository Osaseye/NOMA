import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle,
  Globe,
  MapPin,
  Storefront,
  Trash,
  WhatsappLogo,
  XCircle,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { AdminTitle } from '../../components/admin/AdminTitle'
import { brand } from '../../constants/brand'
import { emailService } from '../../services/email/emailService'
import { useAdminStore } from '../../store/adminStore'
import { useVendorApplicationStore } from '../../store/vendorApplicationStore'
import type { VendorApplication, VendorApplicationStatus } from '../../types/commerce'

function buildVendorWhatsAppHref(app: VendorApplication): string {
  const digits = app.whatsappNumber.replace(/\D/g, '')
  const normalized = digits.startsWith('0') ? `234${digits.slice(1)}` : digits
  const handle =
    app.preferredHandle ||
    app.brandName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  const msg = `Hi ${app.contactName.split(' ')[0]}! 🎉 Great news from Shop Noma — your brand "${app.brandName}" has been approved as an Official Brand Partner. We've reserved shopnoma.com.ng/store/${handle} for you. Ready to personalize your storefront page and get your first products live?`
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`
}

function buildSocialHref(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('@')) {
    return `https://instagram.com/${trimmed.slice(1)}`
  }
  if (trimmed.includes('.')) {
    return `https://${trimmed}`
  }
  return `https://instagram.com/${trimmed}`
}

export const VendorApplicationsPage: React.FC = () => {
  const { applications, updateStatus, deleteApplication } = useVendorApplicationStore()
  const { settings } = useAdminStore()
  const [filter, setFilter] = useState<'all' | VendorApplicationStatus>('all')
  const [processingId, setProcessingId] = useState<string | null>(null)

  const whatsappDigits = settings.whatsappNumber?.replace(/\D/g, '')
  const adminWhatsappUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : brand.whatsapp

  const counts = useMemo(() => {
    return {
      all: applications.length,
      pending: applications.filter((a) => a.status === 'pending').length,
      approved: applications.filter((a) => a.status === 'approved').length,
      declined: applications.filter((a) => a.status === 'declined').length,
    }
  }, [applications])

  const filtered = useMemo(() => {
    if (filter === 'all') return applications
    return applications.filter((a) => a.status === filter)
  }, [applications, filter])

  const handleApprove = async (app: VendorApplication) => {
    setProcessingId(app.id)
    try {
      await updateStatus(app.id, 'approved')
      const emailSent = await emailService.sendVendorApplicationApprovedEmail(
        {
          contactName: app.contactName,
          brandName: app.brandName,
          email: app.email,
          preferredHandle: app.preferredHandle,
        },
        {
          adminEmail: settings.supportEmail || brand.email,
          whatsappUrl: adminWhatsappUrl,
        },
      )
      toast.success(
        emailSent
          ? `${app.brandName} approved & approval email sent! Tap WhatsApp to reach out.`
          : `${app.brandName} approved! Tap WhatsApp to message them.`,
      )
    } catch (err) {
      console.error('Approve vendor error:', err)
      toast.error('Could not approve application right now.')
    } finally {
      setProcessingId(null)
    }
  }

  const handleDecline = async (app: VendorApplication) => {
    setProcessingId(app.id)
    try {
      await updateStatus(app.id, 'declined')
      toast.success(`${app.brandName} marked as declined.`)
    } catch (err) {
      console.error('Decline vendor error:', err)
      toast.error('Could not update application status.')
    } finally {
      setProcessingId(null)
    }
  }

  const handleDelete = async (app: VendorApplication) => {
    if (!window.confirm(`Delete application from "${app.brandName}"? This cannot be undone.`)) {
      return
    }
    setProcessingId(app.id)
    try {
      await deleteApplication(app.id)
      toast.success(`Deleted ${app.brandName} application.`)
    } catch (err) {
      console.error('Delete vendor application error:', err)
      toast.error('Could not delete application.')
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminTitle
        title="Vendor Applications"
        detail="Review Instagram & independent brand applications, send approval emails, and onboard via WhatsApp."
      />

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        {(['all', 'pending', 'approved', 'declined'] as const).map((tab) => (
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

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Storefront size={32} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-900">No applications here yet</p>
          <p className="mt-1 text-xs text-slate-500">
            New brand submissions from /sell will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const socialHref = buildSocialHref(app.socialHandle)
            const waHref = buildVendorWhatsAppHref(app)
            const isBusy = processingId === app.id

            return (
              <div
                key={app.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-bold text-slate-950">{app.brandName}</h3>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                          app.status === 'approved'
                            ? 'text-emerald-700'
                            : app.status === 'declined'
                              ? 'text-rose-600'
                              : 'text-[#1049EB]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            app.status === 'approved'
                              ? 'bg-emerald-600'
                              : app.status === 'declined'
                                ? 'bg-rose-500'
                                : 'bg-[#FEB719]'
                          }`}
                        />
                        {app.status}
                      </span>
                      <span className="text-xs text-slate-400">
                        · {new Date(app.createdAt).toLocaleDateString('en-NG', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">{app.contactName}</span>
                      <span>{app.whatsappNumber}</span>
                      <a href={`mailto:${app.email}`} className="hover:text-[#1049EB] hover:underline">
                        {app.email}
                      </a>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} className="text-slate-400" />
                        {app.location}
                      </span>
                      {socialHref ? (
                        <a
                          href={socialHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#1049EB] hover:underline"
                        >
                          <Globe size={13} />
                          <span>{app.socialHandle}</span>
                        </a>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-500">
                      <span>
                        Category:{' '}
                        <strong className="font-semibold text-slate-800">
                          {app.primaryCategory}
                        </strong>
                      </span>
                      <span>
                        Catalog:{' '}
                        <strong className="font-semibold text-slate-800">
                          {app.catalogSize} items
                        </strong>
                      </span>
                      <span>
                        Model:{' '}
                        <strong className="font-semibold capitalize text-slate-800">
                          {app.businessType}
                        </strong>
                      </span>
                      {app.preferredHandle ? (
                        <span>
                          Handle:{' '}
                          <strong className="font-semibold text-slate-800">
                            /store/{app.preferredHandle}
                          </strong>
                        </span>
                      ) : null}
                      {app.brandAesthetic ? (
                        <span>
                          Vibe:{' '}
                          <strong className="font-semibold text-slate-800">
                            {app.brandAesthetic}
                          </strong>
                        </span>
                      ) : null}
                    </div>

                    {app.brandPitch ? (
                      <p className="pt-2 text-sm leading-relaxed text-slate-700">{app.brandPitch}</p>
                    ) : null}
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {app.status !== 'approved' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(app)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1049EB] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0D3EC7] disabled:opacity-60"
                      >
                        <CheckCircle size={15} weight="bold" />
                        <span>Approve &amp; Email</span>
                      </button>
                    ) : (
                      <Link
                        to={`/admin/brand-stores?name=${encodeURIComponent(
                          app.brandName,
                        )}&slug=${encodeURIComponent(
                          app.preferredHandle || '',
                        )}&location=${encodeURIComponent(
                          app.location,
                        )}&ig=${encodeURIComponent(
                          app.socialHandle,
                        )}&wa=${encodeURIComponent(
                          app.whatsappNumber,
                        )}&email=${encodeURIComponent(
                          app.email,
                        )}&bio=${encodeURIComponent(app.brandPitch)}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1049EB] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0D3EC7]"
                      >
                        <Storefront size={15} weight="bold" />
                        <span>Create Storefront</span>
                      </Link>
                    )}

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                    >
                      <WhatsappLogo size={15} weight="fill" className="text-emerald-400" />
                      <span>Message on WhatsApp</span>
                    </a>

                    {app.status === 'pending' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecline(app)}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:text-rose-600 disabled:opacity-60"
                      >
                        <XCircle size={15} />
                        <span>Decline</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(app)}
                      title="Delete application"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition-colors hover:border-rose-300 hover:text-rose-600 disabled:opacity-60"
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
