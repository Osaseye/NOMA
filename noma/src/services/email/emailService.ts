import type { Order, OrderStatus } from '../../types/commerce'
import {
  adminNewOrderEmail,
  adminNewRefundAlertEmail,
  adminNewVendorApplicationEmail,
  adminSupportAlertEmail,
  customerWelcomeEmail,
  newsletterWelcomeEmail,
  orderCancelledEmail,
  orderConfirmedEmail,
  orderDeliveredEmail,
  orderDispatchedEmail,
  refundRequestReceivedEmail,
  refundStatusUpdateEmail,
  storeUpdateEmail,
  vendorApplicationApprovedEmail,
  vendorApplicationReceivedEmail,
  type RenderedEmail,
} from './templates'

const EMAIL_WORKER_URL = 'https://noma-r2-api.inventra.workers.dev/api/email/send'

interface SendEmailPayload {
  to: string | string[]
  subject: string
  html: string
  text: string
  replyTo?: string
  from?: string
}

async function postEmail(payload: SendEmailPayload): Promise<boolean> {
  try {
    const res = await fetch(EMAIL_WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      console.warn(`Noma email send notice (HTTP ${res.status}):`, errText)
      return false
    }
    return true
  } catch (err) {
    console.warn('Noma email send notice:', err)
    return false
  }
}

function resolveStorefrontUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return 'https://shopnoma.com.ng'
}

export const emailService = {
  sendRaw: postEmail,

  sendOrderConfirmedEmails: async (
    order: Order,
    options?: { adminEmail?: string; whatsappUrl?: string; etaText?: string },
  ) => {
    const storefrontUrl = resolveStorefrontUrl()
    const items = (order.items || []).map((i) => ({
      name: i.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      size: i.size,
    }))
    const subtotal = Math.max(0, order.total - (order.deliveryFee || 0))

    const tasks: Promise<boolean>[] = []

    if (order.email && order.email.includes('@')) {
      const customerMail = orderConfirmedEmail({
        orderId: order.id,
        customerName: order.customer,
        items,
        subtotal,
        deliveryFee: order.deliveryFee || 0,
        total: order.total,
        deliveryArea: order.deliveryArea || order.state || 'Nigeria',
        address: order.address,
        etaText: options?.etaText,
        paymentRef: order.paymentRef,
        storefrontUrl,
        whatsappUrl: options?.whatsappUrl,
      })
      tasks.push(
        postEmail({
          to: order.email.trim(),
          ...customerMail,
          replyTo: options?.adminEmail,
        }),
      )
    }

    if (options?.adminEmail && options.adminEmail.includes('@')) {
      const adminMail = adminNewOrderEmail({
        orderId: order.id,
        customerName: order.customer,
        customerPhone: order.phone,
        customerEmail: order.email,
        deliveryArea: order.deliveryArea || order.state || 'Nigeria',
        items,
        total: order.total,
        deliveryFee: order.deliveryFee || 0,
        markupEarned: order.markupEarned,
        paymentMethod: order.paymentMethod,
        paymentRef: order.paymentRef,
        storefrontUrl,
      })
      tasks.push(
        postEmail({
          to: options.adminEmail.trim(),
          ...adminMail,
          replyTo: order.email,
        }),
      )
    }

    if (Array.isArray(order.vendorEmails) && order.vendorEmails.length > 0) {
      const uniqueVendorEmails = Array.from(
        new Set(
          order.vendorEmails
            .map((e) => e.trim().toLowerCase())
            .filter((e) => e.includes('@') && e !== options?.adminEmail?.trim().toLowerCase()),
        ),
      )
      for (const vendorEmail of uniqueVendorEmails) {
        const vendorMail = adminNewOrderEmail({
          orderId: order.id,
          customerName: order.customer,
          customerPhone: order.phone,
          customerEmail: order.email,
          deliveryArea: order.deliveryArea || order.state || 'Nigeria',
          items,
          total: order.total,
          deliveryFee: order.deliveryFee || 0,
          markupEarned: 0,
          paymentMethod: order.paymentMethod,
          paymentRef: order.paymentRef,
          storefrontUrl: `${storefrontUrl}/vendor`,
        })
        tasks.push(
          postEmail({
            to: vendorEmail,
            subject: `New Brand Order ${order.id} on Shop Noma`,
            html: vendorMail.html,
            text: `${vendorMail.text}\n\nManage this order in your Vendor Portal: ${storefrontUrl}/vendor`,
            replyTo: options?.adminEmail,
          }),
        )
      }
    }

    await Promise.allSettled(tasks)
  },

  sendOrderStatusEmail: async (
    order: Order,
    nextStatus: OrderStatus,
    options?: { adminEmail?: string; whatsappUrl?: string; riderNote?: string },
  ): Promise<boolean> => {
    if (!order.email || !order.email.includes('@')) return false

    const storefrontUrl = resolveStorefrontUrl()
    let rendered: RenderedEmail | null = null

    if (nextStatus === 'dispatched') {
      rendered = orderDispatchedEmail({
        orderId: order.id,
        customerName: order.customer,
        deliveryArea: order.deliveryArea || order.state || 'Nigeria',
        riderNote: options?.riderNote,
        storefrontUrl,
        whatsappUrl: options?.whatsappUrl,
      })
    } else if (nextStatus === 'delivered') {
      rendered = orderDeliveredEmail({
        orderId: order.id,
        customerName: order.customer,
        items: (order.items || []).map((i) => ({ name: i.name, slug: i.slug })),
        storefrontUrl,
        whatsappUrl: options?.whatsappUrl,
      })
    } else if (nextStatus === 'cancelled') {
      rendered = orderCancelledEmail({
        orderId: order.id,
        customerName: order.customer,
        total: order.total,
        wasPaid: Boolean(order.paymentRef && !order.paymentRef.startsWith('POD-')),
        storefrontUrl,
        whatsappUrl: options?.whatsappUrl,
      })
    } else if (nextStatus === 'packed') {
      rendered = storeUpdateEmail({
        recipientName: order.customer,
        title: `Your order ${order.id} is packed and ready`,
        introParagraph: `We have finished quality-checking and packing your Noma order ${order.id}.`,
        highlights: [
          {
            leadIn: 'Next step',
            detail:
              'Your package is queued for rider pickup. We will send you another email as soon as it is out for delivery.',
          },
        ],
        ctaLabel: `Track order ${order.id}`,
        ctaUrl: `${storefrontUrl}/orders/${encodeURIComponent(order.id)}`,
        storefrontUrl,
      })
    }

    if (!rendered) return false

    return postEmail({
      to: order.email.trim(),
      ...rendered,
      replyTo: options?.adminEmail,
    })
  },

  sendCustomerWelcomeEmail: async (email: string, name: string, whatsappUrl?: string) => {
    if (!email || !email.includes('@')) return false
    const rendered = customerWelcomeEmail({
      customerName: name,
      storefrontUrl: resolveStorefrontUrl(),
      whatsappUrl,
    })
    return postEmail({ to: email.trim(), ...rendered })
  },

  sendNewsletterWelcomeEmail: async (email: string) => {
    if (!email || !email.includes('@')) return false
    const rendered = newsletterWelcomeEmail({
      storefrontUrl: resolveStorefrontUrl(),
    })
    return postEmail({ to: email.trim(), ...rendered })
  },

  sendSupportAlertEmail: async (
    payload: {
      senderName: string
      senderEmail?: string
      senderPhone?: string
      subject: string
      message: string
    },
    adminEmail?: string,
  ) => {
    if (!adminEmail || !adminEmail.includes('@')) return false
    const rendered = adminSupportAlertEmail({
      ...payload,
      storefrontUrl: resolveStorefrontUrl(),
    })
    return postEmail({
      to: adminEmail.trim(),
      ...rendered,
      replyTo: payload.senderEmail,
    })
  },

  sendVendorApplicationSubmittedEmails: async (
    application: {
      brandName: string
      contactName: string
      whatsappNumber: string
      email: string
      socialHandle: string
      location: string
      primaryCategory: string
      catalogSize: string
      businessType: string
      brandPitch: string
      preferredHandle?: string
      brandAesthetic?: string
    },
    options?: { adminEmail?: string; whatsappUrl?: string },
  ) => {
    const storefrontUrl = resolveStorefrontUrl()
    const tasks: Promise<boolean>[] = []

    if (application.email && application.email.includes('@')) {
      const vendorMail = vendorApplicationReceivedEmail({
        contactName: application.contactName,
        brandName: application.brandName,
        preferredHandle: application.preferredHandle,
        storefrontUrl,
        whatsappUrl: options?.whatsappUrl,
      })
      tasks.push(
        postEmail({
          to: application.email.trim(),
          ...vendorMail,
          replyTo: options?.adminEmail,
        }),
      )
    }

    const targetAdminEmail = options?.adminEmail || 'support@shopnoma.com.ng'
    if (targetAdminEmail.includes('@')) {
      const adminMail = adminNewVendorApplicationEmail({
        ...application,
        storefrontUrl,
      })
      tasks.push(
        postEmail({
          to: targetAdminEmail.trim(),
          ...adminMail,
          replyTo: application.email,
        }),
      )
    }

    await Promise.allSettled(tasks)
  },

  sendVendorApplicationApprovedEmail: async (
    application: {
      contactName: string
      brandName: string
      email: string
      preferredHandle?: string
    },
    options?: { adminEmail?: string; whatsappUrl?: string },
  ): Promise<boolean> => {
    if (!application.email || !application.email.includes('@')) return false
    const rendered = vendorApplicationApprovedEmail({
      contactName: application.contactName,
      brandName: application.brandName,
      preferredHandle: application.preferredHandle,
      storefrontUrl: resolveStorefrontUrl(),
      whatsappUrl: options?.whatsappUrl,
    })
    return postEmail({
      to: application.email.trim(),
      ...rendered,
      replyTo: options?.adminEmail,
    })
  },

  sendRefundRequestSubmittedEmails: async (
    payload: {
      customerName: string
      customerEmail: string
      customerPhone: string
      orderId: string
      resolutionLabel: string
      reason: string
      amount: number
      freePickupEligible: boolean
    },
    options?: { adminEmail?: string; whatsappUrl?: string },
  ) => {
    const storefrontUrl = resolveStorefrontUrl()
    const tasks: Promise<boolean>[] = []

    if (payload.customerEmail && payload.customerEmail.includes('@')) {
      const customerMail = refundRequestReceivedEmail({
        customerName: payload.customerName,
        orderId: payload.orderId,
        resolutionLabel: payload.resolutionLabel,
        reason: payload.reason,
        freePickupEligible: payload.freePickupEligible,
        storefrontUrl,
        whatsappUrl: options?.whatsappUrl,
      })
      tasks.push(
        postEmail({
          to: payload.customerEmail.trim(),
          ...customerMail,
          replyTo: options?.adminEmail,
        }),
      )
    }

    const targetAdminEmail = options?.adminEmail || 'support@shopnoma.com.ng'
    if (targetAdminEmail.includes('@')) {
      const adminMail = adminNewRefundAlertEmail({
        orderId: payload.orderId,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        customerEmail: payload.customerEmail,
        resolutionLabel: payload.resolutionLabel,
        reason: payload.reason,
        amount: payload.amount,
        storefrontUrl,
      })
      tasks.push(
        postEmail({
          to: targetAdminEmail.trim(),
          ...adminMail,
          replyTo: payload.customerEmail || undefined,
        }),
      )
    }

    await Promise.allSettled(tasks)
  },

  sendRefundStatusEmail: async (
    payload: {
      customerName: string
      customerEmail: string
      orderId: string
      status: 'approved' | 'refunded' | 'declined'
      resolutionLabel: string
      amount?: number
      refundReference?: string
      adminNote?: string
    },
    options?: { adminEmail?: string; whatsappUrl?: string },
  ): Promise<boolean> => {
    if (!payload.customerEmail || !payload.customerEmail.includes('@')) return false
    const rendered = refundStatusUpdateEmail({
      ...payload,
      storefrontUrl: resolveStorefrontUrl(),
      whatsappUrl: options?.whatsappUrl,
    })
    return postEmail({
      to: payload.customerEmail.trim(),
      ...rendered,
      replyTo: options?.adminEmail,
    })
  },

  sendBrandStoreLiveEmail: async (payload: {
    brandName: string
    slug: string
    ownerEmail: string
  }): Promise<boolean> => {
    const email = payload.ownerEmail?.trim()
    if (!email || !email.includes('@')) return false
    const origin = resolveStorefrontUrl()
    const storeUrl = `${origin}/store/${encodeURIComponent(payload.slug)}`
    const portalUrl = `${origin}/vendor`
    const subject = `Your Official ${payload.brandName} Storefront is Live on Shop Noma!`
    const text = [
      `Congratulations! Your official ${payload.brandName} storefront is now live on Shop Noma.`,
      ``,
      `Your Public Storefront: ${storeUrl}`,
      `Your Vendor Portal: ${portalUrl}`,
      ``,
      `First time logging in? Visit ${portalUrl}, tap "First time here? Activate your approved email", enter ${email} and choose a password to upload products, set prices, and track customer orders.`,
    ].join('\n')
    const html = `
      <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
        <div style="height: 5px; background: linear-gradient(90deg, #1049EB 70%, #FEB719 70%);"></div>
        <div style="padding: 32px;">
          <p style="font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #1049EB; margin: 0 0 8px;">SHOP NOMA PARTNER BRAND</p>
          <h1 style="font-size: 24px; color: #0f172a; margin: 0 0 12px;">${payload.brandName} is now live on Shop Noma!</h1>
          <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 24px;">
            Your bespoke brand storefront has been designed and published. Share your storefront link on Instagram, WhatsApp, and TikTok, and use your private Vendor Portal to upload products, set prices, and monitor customer orders in real time.
          </p>
          <div style="margin-bottom: 24px;">
            <a href="${storeUrl}" style="display: inline-block; background: #1049EB; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 22px; border-radius: 999px; margin-right: 10px;">Open Your Storefront</a>
            <a href="${portalUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 22px; border-radius: 999px;">Activate Vendor Portal</a>
          </div>
          <div style="background: #f8fafc; border-radius: 12px; padding: 16px; font-size: 12px; color: #475569; line-height: 1.6;">
            <strong>Approved Portal Email:</strong> ${email}<br/>
            <strong>Storefront Link:</strong> <a href="${storeUrl}" style="color: #1049EB;">${storeUrl}</a><br/>
            <strong>Vendor Portal:</strong> <a href="${portalUrl}" style="color: #1049EB;">${portalUrl}</a>
          </div>
        </div>
      </div>
    `
    return postEmail({
      to: email,
      subject,
      html,
      text,
      replyTo: 'support@shopnoma.com.ng',
    })
  },
}
