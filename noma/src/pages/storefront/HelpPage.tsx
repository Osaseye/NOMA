import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CaretDown,
  CheckCircle,
  EnvelopeSimple,
  MagnifyingGlass,
  Package,
  PaperPlaneTilt,
  Storefront,
  WhatsappLogo,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { brand } from '../../constants/brand'
import { emailService } from '../../services/email/emailService'
import { feedbackService } from '../../services/firebase/feedbackService'
import { useAdminStore } from '../../store/adminStore'

type FaqTopic =
  | 'All'
  | 'Orders & Delivery'
  | 'Payments'
  | 'Returns & Exchanges'
  | 'Wholesale & Bulk'
  | 'Selling on Noma'

interface FaqItem {
  id: string
  topic: Exclude<FaqTopic, 'All'>
  question: string
  answer: string
}

const FAQ_TOPICS: FaqTopic[] = [
  'All',
  'Orders & Delivery',
  'Payments',
  'Returns & Exchanges',
  'Wholesale & Bulk',
  'Selling on Noma',
]

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'delivery-timelines',
    topic: 'Orders & Delivery',
    question: 'How fast is delivery within Lagos and to other Nigerian states?',
    answer:
      'Orders within Lagos are typically delivered within 24–48 hours (same-day express is available on eligible orders placed before noon). Nationwide deliveries to Abuja, Port Harcourt, Ibadan, Kano, and other states take 2–5 business days via verified dispatch partners.',
  },
  {
    id: 'track-order',
    topic: 'Orders & Delivery',
    question: 'How do I track my order status?',
    answer:
      'Visit the Track Your Order page (/orders) and enter your Order ID or sign into your account. You will also receive automatic email updates from Shop Noma when your order is confirmed, packed, dispatched, and delivered.',
  },
  {
    id: 'payment-methods',
    topic: 'Payments',
    question: 'What payment methods does Shop Noma accept?',
    answer:
      'You can pay securely in-page via instant Bank Transfer, Debit/Credit Card (Verve, Visa, Mastercard), or USSD through our encrypted checkout partner. Pay on Delivery is also available for eligible Lagos orders.',
  },
  {
    id: 'payment-security',
    topic: 'Payments',
    question: 'My bank transfer went through — how soon is my order confirmed?',
    answer:
      'Transfers are verified automatically within seconds and your order confirmation email is sent right away. If you ever experience a bank network delay, message us on WhatsApp with your Order ID or transfer reference and we will confirm it immediately.',
  },
  {
    id: 'returns-window',
    topic: 'Returns & Exchanges',
    question: 'What is your return and size exchange policy?',
    answer:
      'Unused items in their original packaging can be exchanged or returned within 7 days of delivery — especially for footwear or fashion sizing. Reach out via WhatsApp or the message form below with your Order ID and we will arrange pickup or swap.',
  },
  {
    id: 'damaged-item',
    topic: 'Returns & Exchanges',
    question: 'What if an appliance or item arrives damaged or incorrect?',
    answer:
      'Every product is quality-checked before dispatch, but if anything arrives damaged or incorrect, contact us within 48 hours of delivery with a quick photo and we will replace or refund it at zero extra cost to you.',
  },
  {
    id: 'wholesale-bulk',
    topic: 'Wholesale & Bulk',
    question: 'Do you offer wholesale or bulk pricing for resellers and businesses?',
    answer:
      'Yes! We supply bulk footwear, fashion, kitchenware, and home appliances to resellers and corporate buyers across Nigeria. Chat with our team on WhatsApp or send us a message below with the items and quantities you need for custom wholesale pricing.',
  },
  {
    id: 'sell-on-noma',
    topic: 'Selling on Noma',
    question: 'I run an Instagram or WhatsApp brand — how do I sell on Shop Noma?',
    answer:
      'Apply through our Brand Partner onboarding page (/sell) in under 2 minutes. We review every brand within 24–48 hours, and once approved, our team reaches out on WhatsApp to build your personalized storefront page and upload your catalog.',
  },
]

const CONTACT_TOPICS = [
  'Order Status & Delivery',
  'Payment & Billing',
  'Return or Size Exchange',
  'Wholesale / Bulk Inquiry',
  'Selling on Shop Noma',
  'General Question',
]

export const HelpPage: React.FC = () => {
  const { settings } = useAdminStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTopic, setActiveTopic] = useState<FaqTopic>('All')
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id)

  // Contact form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [topic, setTopic] = useState(CONTACT_TOPICS[0])
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sentSuccess, setSentSuccess] = useState(false)

  const whatsappDigits = settings.whatsappNumber?.replace(/\D/g, '')
  const whatsappBaseUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : brand.whatsapp
  const whatsappHelpHref = `${whatsappBaseUrl}?text=${encodeURIComponent(
    'Hello Shop Noma, I need help with an order or product question.',
  )}`
  const supportEmail = settings.supportEmail || brand.email

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return FAQ_ITEMS.filter((item) => {
      const topicMatch = activeTopic === 'All' || item.topic === activeTopic
      if (!topicMatch) return false
      if (!q) return true
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      )
    })
  }, [activeTopic, searchQuery])

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !message.trim()) {
      toast.error('Please enter your name and message.')
      return
    }
    setSending(true)
    try {
      await feedbackService.submitFeedback({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        topic,
        message: message.trim(),
      })

      void emailService.sendSupportAlertEmail(
        {
          senderName: name.trim(),
          senderEmail: email.trim() || undefined,
          senderPhone: phone.trim() || undefined,
          subject: topic,
          message: message.trim(),
        },
        supportEmail,
      )

      setSentSuccess(true)
      setName('')
      setEmail('')
      setPhone('')
      setMessage('')
      toast.success('Message sent! Our support team will get back to you shortly.')
    } catch (err) {
      console.error('Support message submit error:', err)
      toast.error('Could not send your message right now. Try chatting with us on WhatsApp.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="min-h-[80vh] overflow-x-clip bg-white">
      {/* Editorial Hero with Side-Peeking Illustration on Desktop & Clean Top Crop on Mobile */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Mobile Top Editorial Illustration */}
            <div className="mx-auto max-w-[260px] lg:hidden">
              <img
                src="/images/help-concierge-side.jpg"
                alt="Shop Noma Support Concierge"
                className="mx-auto max-h-52 w-auto object-contain"
              />
            </div>

            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1049EB]">
                <span className="h-2 w-2 rounded-full bg-[#FEB719]" />
                <span>Shop Noma Help Center</span>
              </div>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                How can we help you today?
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Find quick answers on delivery across Nigeria, payments, returns, wholesale orders,
                or send a direct note to our concierge team.
              </p>

              {/* Live FAQ Search */}
              <div className="relative mt-6 max-w-xl">
                <MagnifyingGlass
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search delivery, payment, returns, wholesale..."
                  className="h-12 w-full rounded-full border border-slate-200 bg-[#F4F4F5] pl-11 pr-4 text-sm text-slate-950 placeholder:text-slate-500 transition-colors focus:border-[#1049EB] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Quick Action Links */}
              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-semibold">
                <Link
                  to="/orders"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-800 transition-colors hover:border-slate-950"
                >
                  <Package size={15} className="text-[#1049EB]" />
                  <span>Track an Order</span>
                </Link>
                <Link
                  to="/returns"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-800 transition-colors hover:border-slate-950"
                >
                  <ArrowRight size={15} className="text-[#1049EB]" />
                  <span>Returns &amp; Refunds</span>
                </Link>
                <a
                  href={whatsappHelpHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-800 transition-colors hover:border-slate-950"
                >
                  <WhatsappLogo size={15} weight="fill" className="text-emerald-600" />
                  <span>WhatsApp Concierge</span>
                </a>
                <Link
                  to="/sell"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-800 transition-colors hover:border-slate-950"
                >
                  <Storefront size={15} className="text-[#1049EB]" />
                  <span>Sell on Noma</span>
                </Link>
              </div>
            </div>

            {/* Desktop Side-Peeking Editorial Illustration */}
            <div className="hidden lg:col-span-5 lg:block">
              <div className="relative -mr-6 xl:-mr-12">
                <img
                  src="/images/help-concierge-side.jpg"
                  alt="Shop Noma Support Concierge"
                  className="ml-auto max-h-[360px] w-auto object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: FAQs + Send Us a Message */}
      <section className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left 7 Cols: Searchable Topic FAQs */}
          <div className="lg:col-span-7">
            <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
              Frequently Asked Questions
            </h2>

            {/* Topic Filter Pills */}
            <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1">
              {FAQ_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setActiveTopic(t)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    activeTopic === t
                      ? 'bg-[#1049EB] text-white'
                      : 'bg-[#F4F4F5] text-slate-700 hover:bg-slate-200 hover:text-slate-950'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Accordion List */}
            <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
              {filteredFaqs.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No FAQ matches &ldquo;{searchQuery}&rdquo;. Send us a message on the right and
                  we&apos;ll help right away.
                </div>
              ) : (
                filteredFaqs.map((faq) => {
                  const isOpen = openFaqId === faq.id
                  return (
                    <div key={faq.id} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="flex w-full items-start justify-between gap-4 text-left"
                        aria-expanded={isOpen}
                      >
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {faq.topic}
                          </span>
                          <p className="mt-0.5 text-sm font-semibold text-slate-950 sm:text-[15px]">
                            {faq.question}
                          </p>
                        </div>
                        <CaretDown
                          size={16}
                          weight="bold"
                          className={`mt-1 shrink-0 text-slate-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#1049EB]' : ''
                          }`}
                        />
                      </button>
                      {isOpen ? (
                        <p className="mt-3 pr-6 text-sm leading-relaxed text-slate-600">
                          {faq.answer}
                        </p>
                      ) : null}
                    </div>
                  )
                })
              )}
            </div>

            {/* Brand Partner Callout Row */}
            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1049EB]">
                  For IG &amp; Independent Brands
                </p>
                <p className="mt-1 text-sm font-bold text-slate-950">
                  Want to open your own branded storefront on Shop Noma?
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Apply in 2 minutes and our onboarding team will set up your storefront via
                  WhatsApp.
                </p>
              </div>
              <Link
                to="/sell"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-slate-950 px-5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <span>Apply to Sell</span>
                <ArrowRight size={14} weight="bold" />
              </Link>
            </div>
          </div>

          {/* Right 5 Cols: Send Us a Message Form + Direct Contact */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
              <h2 className="text-lg font-bold tracking-tight text-slate-950">
                Send us a message
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Have a specific order question or bulk request? Drop a note and our team will reply
                by email or WhatsApp.
              </p>

              {sentSuccess ? (
                <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-center">
                  <CheckCircle size={28} weight="fill" className="mx-auto text-[#1049EB]" />
                  <p className="mt-2.5 text-sm font-bold text-slate-950">Message received</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Thank you for reaching out. Our support team will respond shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSentSuccess(false)}
                    className="mt-4 text-xs font-semibold text-[#1049EB] hover:underline"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="help-name"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Your Name *
                    </label>
                    <input
                      id="help-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="help-email"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Email Address
                      </label>
                      <input
                        id="help-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="help-phone"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Phone / WhatsApp
                      </label>
                      <input
                        id="help-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0803 123 4567"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="help-topic"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Topic
                    </label>
                    <select
                      id="help-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 focus:border-[#1049EB] focus:outline-none"
                    >
                      {CONTACT_TOPICS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="help-message"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Message *
                    </label>
                    <textarea
                      id="help-message"
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Include your Order ID if asking about an existing order..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1049EB] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1049EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0D3EC7] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <PaperPlaneTilt size={16} weight="bold" />
                    <span>{sending ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </form>
              )}

              {/* Direct Support Channels */}
              <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 text-xs text-slate-600">
                <a
                  href={`mailto:${supportEmail}`}
                  className="flex items-center gap-2.5 font-medium hover:text-[#1049EB]"
                >
                  <EnvelopeSimple size={16} className="text-[#1049EB]" />
                  <span>{supportEmail}</span>
                </a>
                <a
                  href={whatsappHelpHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 font-medium hover:text-slate-950"
                >
                  <WhatsappLogo size={16} weight="fill" className="text-emerald-600" />
                  <span>Chat live on WhatsApp (Mon–Sat, 8am–8pm WAT)</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
