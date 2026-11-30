import React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle,
  Sparkle,
  Storefront,
  WhatsappLogo,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { brand } from '../../constants/brand'
import { useAdminStore } from '../../store/adminStore'

interface GrowthStep {
  number: string
  eyebrow: string
  title: string
  summary: string
  points: string[]
  image: string
  imageAlt: string
}

const GROWTH_STEPS: GrowthStep[] = [
  {
    number: '01',
    eyebrow: '2-Minute Application',
    title: 'Tell us about your brand — zero fees to apply.',
    summary:
      'Share your brand name, Instagram or WhatsApp handle, and the kind of products you sell. You do not need a website, technical skills, or bank documents to get started.',
    points: [
      'Takes under 2 minutes from your phone',
      'Reserve your preferred Shop Noma storefront link right away',
      'Reviewed by our curation team within 24–48 hours',
    ],
    image: '/images/how-step-apply.jpg',
    imageAlt: 'Brand founder applying to sell on Shop Noma from her phone',
  },
  {
    number: '02',
    eyebrow: 'White-Glove Setup on WhatsApp',
    title: 'We build your own personalized storefront together.',
    summary:
      'Once approved, a Shop Noma onboarding specialist reaches out on WhatsApp. Send us your logo, favorite brand colors, and product photos — we design your unique storefront space and write studio-grade product copy for you.',
    points: [
      'Your own dedicated link (e.g. shopnoma.com.ng/store/your-brand)',
      'Tailored brand touches — colors, logo, and signature styling so it feels truly yours',
      'Clean product titles, descriptions, and categories handled by our team',
    ],
    image: '/images/how-step-storefront.jpg',
    imageAlt: 'Brand owner and Shop Noma specialist personalizing a storefront together',
  },
  {
    number: '03',
    eyebrow: 'Trusted Checkout',
    title: 'Share one clean link — stop losing buyers in DMs.',
    summary:
      'Drop your Shop Noma storefront link in your Instagram bio, TikTok, or WhatsApp status. Shoppers browse your full catalog with clear prices and pay instantly via Bank Transfer or Card with full buyer confidence.',
    points: [
      'No more endless “how much?” or “is this available?” DM drop-offs',
      'Instant in-page Bank Transfer & Card checkout via Shop Noma',
      'Every product link shows a crisp product preview when shared on WhatsApp',
    ],
    image: '/images/how-step-orders.jpg',
    imageAlt: 'Shopper completing instant checkout while brand owner receives order',
  },
  {
    number: '04',
    eyebrow: 'Nationwide Reach & Growth',
    title: 'Pack orders, deliver nationwide, and grow your brand.',
    summary:
      'When an order lands, you pack it cleanly and hand it off for dispatch across Lagos and nationwide. Customers get live animated order tracking and email updates — turning first-time buyers into loyal repeat fans.',
    points: [
      'Reach shoppers across Lagos, Abuja, Port Harcourt, and nationwide',
      'Live order tracking and automatic Shop Noma email updates for your buyers',
      'Get discovered by everyday Shop Noma shoppers browsing across categories',
    ],
    image: '/images/how-step-grow.jpg',
    imageAlt: 'Nigerian entrepreneur growing their brand with nationwide Shop Noma deliveries',
  },
]

const WHY_BRANDS_LOVE_NOMA = [
  {
    title: 'Zero Website Headaches',
    detail: 'Skip domain renewals, hosting bills, and clunky site builders. Focus on your products while we power your storefront.',
  },
  {
    title: 'Built Around Your Brand Identity',
    detail: 'Your storefront is not a generic listing — we reflect your logo, palette, and brand personality so customers remember you.',
  },
  {
    title: 'Instant Trust With Nigerian Buyers',
    detail: 'Shoppers feel safe paying through Shop Noma’s verified checkout and tracked delivery, boosting your conversion rate.',
  },
  {
    title: 'Retail & Wholesale Ready',
    detail: 'Whether you sell single statement pieces or bulk bales to resellers, Shop Noma supports both seamlessly.',
  },
]

export const HowNomaWorksPage: React.FC = () => {
  const { settings } = useAdminStore()
  const whatsappDigits = settings.whatsappNumber?.replace(/\D/g, '')
  const whatsappBaseUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : brand.whatsapp
  const whatsappVendorHref = `${whatsappBaseUrl}?text=${encodeURIComponent(
    'Hello Shop Noma, I have a quick question about growing my brand on Shop Noma.',
  )}`

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-slate-900">
      {/* Editorial Hero */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1049EB]">
                <span className="h-2 w-2 rounded-full bg-[#FEB719]" />
                <span>How Shop Noma Works · For Brands &amp; IG Vendors</span>
              </div>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-[46px] lg:leading-[1.1]">
                Grow your brand from Instagram DMs to a real online storefront.
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Shop Noma gives independent Nigerian brands a dedicated online home — personalized
                for you on WhatsApp, backed by trusted checkout, studio-grade product copy, and
                nationwide delivery.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/sell"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1049EB] px-7 text-xs font-semibold text-white transition-colors hover:bg-[#0D3EC7] sm:text-sm"
                >
                  <Storefront size={17} weight="fill" className="text-[#FEB719]" />
                  <span>Become a Brand Partner</span>
                  <ArrowRight size={15} weight="bold" />
                </Link>

                <a
                  href="#four-steps"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-6 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-950 hover:text-slate-950 sm:text-sm"
                >
                  See the 4 Steps
                </a>
              </div>
            </motion.div>

            {/* Hero Community Illustration */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <img
                src="/images/vendor-partner-banner.jpg"
                alt="Shop Noma Brand Partners community"
                className="mx-auto w-full max-w-lg rounded-2xl object-contain"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4 Simple Steps (Alternating Editorial Story Rows) */}
      <section id="four-steps" className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1049EB]">
            <Sparkle size={14} weight="fill" className="text-[#FEB719]" />
            <span>Step-by-Step Guide</span>
          </div>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Four simple steps from application to live sales.
          </h2>
        </div>

        <div className="mt-12 space-y-16 lg:space-y-24">
          {GROWTH_STEPS.map((step, index) => {
            const isReversed = index % 2 === 1
            return (
              <div
                key={step.number}
                className="grid grid-cols-1 items-center gap-8 border-t border-slate-200/80 pt-10 lg:grid-cols-12 lg:gap-14 lg:pt-14"
              >
                {/* Illustration */}
                <div
                  className={`flex justify-center lg:col-span-6 ${
                    isReversed ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <img
                    src={step.image}
                    alt={step.imageAlt}
                    loading="lazy"
                    className="w-full max-w-[460px] object-contain"
                  />
                </div>

                {/* Copy */}
                <div
                  className={`lg:col-span-6 ${isReversed ? 'lg:order-1' : 'lg:order-2'}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-xs font-bold tabular-nums text-white">
                      {step.number}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#1049EB]">
                      {step.eyebrow}
                    </span>
                  </div>

                  <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                    {step.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                    {step.summary}
                  </p>

                  <ul className="mt-5 space-y-2.5">
                    {step.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-2.5 text-xs font-medium text-slate-700 sm:text-sm"
                      >
                        <CheckCircle
                          size={17}
                          weight="fill"
                          className="mt-0.5 shrink-0 text-[#1049EB]"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Why Brands Love Shop Noma (Clean Hairline Grid, Zero Colored Boxes) */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Why Nigerian brands grow faster on Shop Noma
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Everything you need to look established online without spending hundreds of thousands
              building a website from scratch.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_BRANDS_LOVE_NOMA.map((item) => (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div>
                  <span className="inline-block h-1.5 w-8 rounded-full bg-[#FEB719]" />
                  <h3 className="mt-4 text-base font-bold text-slate-950">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#1049EB]">
              Ready when you are
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Give your brand its own home on Shop Noma.
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Apply in 2 minutes. Our onboarding team reviews every application within 24–48 hours
              and helps you set up everything cleanly on WhatsApp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/sell"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1049EB] px-7 text-xs font-semibold text-white transition-colors hover:bg-[#0D3EC7] sm:text-sm"
            >
              <span>Apply to Sell Now</span>
              <ArrowRight size={15} weight="bold" />
            </Link>

            <a
              href={whatsappVendorHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-950 sm:text-sm"
            >
              <WhatsappLogo size={17} weight="fill" className="text-emerald-600" />
              <span>Ask on WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
