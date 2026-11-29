import { Plus, UploadSimple } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { AdminTitle } from '../../components/admin/AdminTitle'
import { AdminProductGrid } from '../../features/product-management/AdminProductGrid'
import { useProductStore } from '../../store/productStore'

export function ProductsPage() {
  const { products } = useProductStore()

  return (
    <div className="flex flex-col gap-6 pb-12">
      <AdminTitle
        title="Product Inventory Catalog"
        detail="Manage storefront products, wholesale and retail pricing, compare-at prices, stock levels, and badges."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/admin/products/batch"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-slate-950"
            >
              <UploadSimple size={14} weight="bold" />
              <span>Bulk Batch Import</span>
            </Link>
            <Link
              to="/admin/products/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <Plus size={14} weight="bold" />
              <span>Add Product</span>
            </Link>
          </div>
        }
      />
      <AdminProductGrid products={products} />
    </div>
  )
}
