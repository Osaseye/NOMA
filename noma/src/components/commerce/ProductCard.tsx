import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Heart, Plus, Star } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { toast } from 'sonner'
import type { Product } from '../../types/commerce'
import {
  getBrandCardRadiusClass,
  isDarkSurfaceTone,
  type BrandThemeTokens,
} from '../../features/brand-stores/brandThemeUtils'
import { useCartStore } from '../../store/cartStore'
import { useUserStore } from '../../store/userStore'
import { trackAddToCart } from '../../utils/analytics'
import { getOptimizedImageUrl } from '../../utils/imageUrl'
import { formatNaira } from '../../utils/pricing'

const MotionLink = motion.create(Link)
const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1]

interface ProductCardProps {
  product: Product
  index?: number
  brandTheme?: BrandThemeTokens
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, index, brandTheme }) => {
  const [added, setAdded] = useState(false)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const prefersReducedMotion = useReducedMotion()
  const navigate = useNavigate()
  const addItem = useCartStore((state) => state.addItem)
  const toggleWishlist = useUserStore((state) => state.toggleWishlist)
  const isWishlisted = useUserStore((state) => state.isInWishlist(product.id))

  const retailCompareAt =
    typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.finalPrice
      ? product.compareAtPrice
      : undefined

  const discountPercent = retailCompareAt
    ? Math.round(((retailCompareAt - product.finalPrice) / retailCompareAt) * 100)
    : 0

  const isOutOfStock = product.stockQty <= 0
  const hasSizes = Boolean(product.sizes && product.sizes.length > 0)

  const secondaryImage =
    product.images && product.images.length > 1
      ? product.images.find((img) => img && img !== product.image && !img.includes('unsplash.com'))
      : undefined

  const primaryImageSrc = getOptimizedImageUrl(product.image, 480, 78)
  const secondaryImageSrc = secondaryImage
    ? getOptimizedImageUrl(secondaryImage, 480, 78)
    : undefined
  const isImageReady = loadedSrc === primaryImageSrc
  const isAboveFold = typeof index === 'number' && index < 8

  const productHref = brandTheme?.brandSlug
    ? `/store/${encodeURIComponent(brandTheme.brandSlug)}/product/${encodeURIComponent(
        product.slug || product.id,
      )}`
    : `/product/${product.slug || product.id}`

  const isDarkBrand = brandTheme ? isDarkSurfaceTone(brandTheme.surfaceTone) : false
  const isBorderless = brandTheme?.cardStyle === 'minimal-borderless'
  const isTallFashion = brandTheme?.cardStyle === 'tall-fashion'
  const isEditorial45 = brandTheme?.cardStyle === 'editorial-4-5'
  const isArched = brandTheme?.uniquenessMotif === 'botanical-arch-frame'
  const isPassepartout = brandTheme?.uniquenessMotif === 'gallery-passepartout'
  const isFloatingInset = brandTheme?.uniquenessMotif === 'floating-border-inset'
  const isLinenStitch = brandTheme?.uniquenessMotif === 'linen-divider-stitch'
  const showIndexNumber =
    brandTheme?.uniquenessMotif === 'editorial-index-numbers' && typeof index === 'number'
  const motifStroke = brandTheme?.motifColor || brandTheme?.accentColor
  const hasAtelierFrame =
    brandTheme?.uniquenessMotif === 'atelier-framed-cards' ||
    brandTheme?.uniquenessMotif === 'gallery-passepartout' ||
    brandTheme?.uniquenessMotif === 'floating-border-inset' ||
    brandTheme?.uniquenessMotif === 'minimal-hairline-grid' ||
    brandTheme?.uniquenessMotif === 'gold-hairline-strips' ||
    brandTheme?.uniquenessMotif === 'headline-strips' ||
    brandTheme?.uniquenessMotif === 'corner-crest-brackets' ||
    brandTheme?.uniquenessMotif === 'linen-divider-stitch'
  const radiusClasses = getBrandCardRadiusClass(brandTheme?.cardRadius)
  const showInnerLogo = Boolean(
    brandTheme &&
      brandTheme.showLogoInCardWell !== false &&
      (brandTheme.logoUrl || brandTheme.brandName),
  )
  const logoPosClass =
    brandTheme?.logoWellPosition === 'bottom-left'
      ? 'left-2.5 justify-start'
      : brandTheme?.logoWellPosition === 'bottom-right'
        ? 'right-2.5 justify-end'
        : 'inset-x-0 justify-center'

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) return

    if (hasSizes) {
      toast.info('Select a size option to add to bag')
      navigate(productHref)
      return
    }

    addItem(product.id)
    trackAddToCart({ id: product.id, name: product.name, price: product.finalPrice, quantity: 1 })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1200)
  }

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleWishlist(product.id)
    toast.success(isWishlisted ? 'Removed from wishlist' : 'Saved to wishlist')
  }

  return (
    <MotionLink
      to={productHref}
      whileHover={prefersReducedMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
      style={{
        ...(brandTheme?.cardBgColor ? { backgroundColor: brandTheme.cardBgColor } : {}),
        ...(hasAtelierFrame && motifStroke
          ? {
              borderColor: `${motifStroke}70`,
              ...(isLinenStitch ? { borderStyle: 'dashed' } : {}),
            }
          : {}),
      }}
      className={`group relative flex h-full flex-col justify-between transition-[border-color,box-shadow] duration-200 ${
        isBorderless
          ? `${radiusClasses.outer} p-1 ${isDarkBrand ? 'text-white' : 'text-slate-900'}`
          : isDarkBrand
            ? `${radiusClasses.outer} border border-white/10 bg-[#121620] p-3 text-white hover:border-white/25 sm:p-4`
            : `${radiusClasses.outer} border border-slate-200/70 bg-white p-3 hover:border-slate-300 hover:shadow-md sm:p-4`
      }`}
    >
      {isFloatingInset && motifStroke ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-1.5 border opacity-35 ${radiusClasses.inner}`}
          style={{ borderColor: motifStroke }}
        />
      ) : null}
      <div>
        {/* Soft Rounded Product Image Well (Supports custom color + inner brand logo at bottom) */}
        <div
          style={{
            ...(brandTheme?.imageWellColor ? { backgroundColor: brandTheme.imageWellColor } : {}),
            ...(isPassepartout && motifStroke
              ? { boxShadow: `inset 0 0 0 1px ${motifStroke}55` }
              : {}),
          }}
          className={`relative w-full overflow-hidden ${
            isArched ? 'rounded-t-[999px] rounded-b-xl' : radiusClasses.inner
          } ${
            isTallFashion ? 'aspect-[3/4]' : isEditorial45 ? 'aspect-[4/5]' : 'aspect-square'
          } ${isDarkBrand ? 'bg-white/95' : 'bg-[#F4F4F5]'}`}
        >
          {showIndexNumber ? (
            <span
              className="pointer-events-none absolute left-2.5 top-2 z-10 font-mono text-[10px] font-semibold tracking-widest opacity-65"
              style={{ color: motifStroke || '#111827' }}
            >
              {String((index ?? 0) + 1).padStart(2, '0')}
            </span>
          ) : null}
          {!isImageReady ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 animate-pulse bg-slate-200/55"
            />
          ) : null}
          <img
            src={primaryImageSrc}
            alt={product.name}
            loading={isAboveFold ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoadedSrc(primaryImageSrc)}
            onError={() => setLoadedSrc(primaryImageSrc)}
            className={`h-full w-full object-contain ${
              showInnerLogo ? 'p-4 pb-8' : 'p-4'
            } mix-blend-multiply transition-all duration-300 ${
              isImageReady ? 'opacity-100' : 'opacity-0'
            } ${secondaryImageSrc ? 'group-hover:opacity-0' : 'group-hover:scale-105'}`}
          />
          {secondaryImageSrc ? (
            <img
              src={secondaryImageSrc}
              alt={`${product.name} alternate view`}
              loading="lazy"
              decoding="async"
              className={`absolute inset-0 h-full w-full object-contain ${
                showInnerLogo ? 'p-4 pb-8' : 'p-4'
              } mix-blend-multiply opacity-0 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100`}
            />
          ) : null}

          {/* Inner Product-Well Brand Logo Signature (Positioned inside bottom of product space) */}
          {showInnerLogo && brandTheme ? (
            <div
              className={`pointer-events-none absolute bottom-2 z-10 flex items-center px-2 ${logoPosClass}`}
            >
              {brandTheme.logoUrl ? (
                <img
                  src={brandTheme.logoUrl}
                  alt={brandTheme.brandName || 'Brand'}
                  className="h-5 max-w-[84px] object-contain opacity-90 drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]"
                />
              ) : (
                <span
                  className="text-[10px] font-extrabold uppercase tracking-[0.16em] opacity-75"
                  style={{ color: brandTheme.primaryColor }}
                >
                  {brandTheme.brandName}
                </span>
              )}
            </div>
          ) : null}

          {/* Top-Left Neutral Badge */}
          <div className="absolute left-2.5 top-2.5 flex flex-col gap-1">
            {isOutOfStock ? (
              <span className="rounded-full bg-slate-900/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                Out of Stock
              </span>
            ) : discountPercent > 0 ? (
              <span className="rounded-full bg-[#1049EB] px-2.5 py-0.5 text-[11px] font-bold text-white">
                -{discountPercent}%
              </span>
            ) : product.discountBadge ? (
              <span className="rounded-full bg-[#1049EB] px-2.5 py-0.5 text-[11px] font-bold text-white">
                {product.discountBadge}
              </span>
            ) : product.badge ? (
              <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold text-slate-800 shadow-2xs ring-1 ring-slate-200/60">
                {product.badge}
              </span>
            ) : null}
          </div>

          {/* Top-Right Wishlist Button */}
          <motion.button
            type="button"
            onClick={handleWishlist}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              isWishlisted
                ? 'bg-white text-rose-500 shadow-2xs'
                : 'bg-white/90 text-slate-500 shadow-2xs hover:bg-white hover:text-rose-500'
            }`}
          >
            <Heart size={15} weight={isWishlisted ? 'fill' : 'regular'} />
          </motion.button>
        </div>

        {/* Category & Product Title */}
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-medium capitalize text-slate-400">
              {product.brand || product.category.replace(/-/g, ' ')}
            </span>
            {typeof product.rating === 'number' && product.rating > 0 ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-600">
                <Star size={12} weight="fill" className="text-[#FEB719]" />
                {product.rating.toFixed(1)}
              </span>
            ) : null}
          </div>

          <h3
            className={`mt-1 line-clamp-2 text-xs font-semibold leading-snug transition-colors sm:text-sm ${
              isDarkBrand
                ? 'text-white group-hover:text-slate-200'
                : 'text-slate-900 group-hover:text-slate-700'
            }`}
          >
            {product.name}
          </h3>
        </div>
      </div>

      {/* Price & Add Button */}
      <div className="mt-3.5 flex items-center justify-between gap-2 pt-2">
        <div className="min-w-0 flex-1">
          <span
            className={`block truncate text-sm font-bold tabular-nums sm:text-base ${
              isDarkBrand ? 'text-white' : 'text-slate-900'
            }`}
          >
            {formatNaira(product.finalPrice)}
          </span>
          {retailCompareAt ? (
            <span className="block truncate text-[11px] tabular-nums text-slate-400 line-through">
              {formatNaira(retailCompareAt)}
            </span>
          ) : null}
        </div>

        {!isOutOfStock ? (
          <motion.button
            type="button"
            onClick={handleAddToCart}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
            aria-label={added ? 'Added to bag' : hasSizes ? 'Select options' : 'Add to bag'}
            style={
              !added && brandTheme?.primaryColor
                ? { backgroundColor: brandTheme.primaryColor, color: '#FFFFFF' }
                : undefined
            }
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1 rounded-full text-xs font-semibold transition-colors sm:w-auto sm:px-3.5 ${
              added
                ? 'bg-emerald-600 text-white'
                : brandTheme?.primaryColor
                  ? 'hover:opacity-90'
                  : 'bg-slate-900 text-white hover:bg-[#1049EB]'
            }`}
          >
            {added ? (
              <>
                <Check size={13} weight="bold" />
                <span className="hidden sm:inline">Added</span>
              </>
            ) : (
              <>
                <Plus size={13} weight="bold" />
                <span className="hidden sm:inline">{hasSizes ? 'Options' : 'Add'}</span>
              </>
            )}
          </motion.button>
        ) : null}
      </div>
    </MotionLink>
  )
}
