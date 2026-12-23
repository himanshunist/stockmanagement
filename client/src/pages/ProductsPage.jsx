import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Eye, Package, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { StockStatusBadge } from '../components/Badge.jsx';
import { useToast } from '../components/Toast.jsx';
import * as productService from '../services/productService.js';
import * as supplierService from '../services/supplierService.js';
import { formatCurrency, formatDateTime } from '../utils/format.js';
import { CATEGORIES } from '../utils/constants.js';

const emptyForm = {
  name: '',
  sku: '',
  category: '',
  description: '',
  unitCost: '',
  sellingPrice: '',
  quantity: '0',
  reorderLevel: '0',
  supplierId: '',
};

function ProductForm({ form, setForm, suppliers, errors, onSubmit, submitting, submitLabel, isEditing }) {
  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">Product name *</label>
          <input id="name" className="input" value={form.name} onChange={set('name')} required maxLength={120} />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
        </div>
        <div>
          <label className="label" htmlFor="sku">SKU *</label>
          <input id="sku" className="input uppercase" value={form.sku} onChange={set('sku')} required maxLength={40} placeholder="e.g. ELEC-001" />
          {errors.sku && <p className="mt-1 text-xs text-red-600">{errors.sku}</p>}
        </div>
        <div>
          <label className="label" htmlFor="category">Category *</label>
          <input id="category" className="input" list="category-options" value={form.category} onChange={set('category')} required maxLength={60} placeholder="Select or type a category" />
          <datalist id="category-options">
            {CATEGORIES.map((c) => <option key={c} value={c} />)}
          </datalist>
          {errors.category && <p className="mt-1 text-xs text-red-600">{errors.category}</p>}
        </div>
        <div>
          <label className="label" htmlFor="supplierId">Supplier</label>
          <select id="supplierId" className="input" value={form.supplierId} onChange={set('supplierId')}>
            <option value="">No supplier</option>
            {suppliers.map((s) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="unitCost">Unit cost (USD) *</label>
          <input id="unitCost" className="input" type="number" min="0" step="0.01" value={form.unitCost} onChange={set('unitCost')} required />
          {errors.unitCost && <p className="mt-1 text-xs text-red-600">{errors.unitCost}</p>}
        </div>
        <div>
          <label className="label" htmlFor="sellingPrice">Selling price (USD) *</label>
          <input id="sellingPrice" className="input" type="number" min="0" step="0.01" value={form.sellingPrice} onChange={set('sellingPrice')} required />
          {errors.sellingPrice && <p className="mt-1 text-xs text-red-600">{errors.sellingPrice}</p>}
        </div>
        <div>
          <label className="label" htmlFor="quantity">Quantity *</label>
          <input
            id="quantity"
            className="input disabled:bg-slate-100 disabled:text-slate-500"
            type="number"
            min="0"
            step="1"
            value={form.quantity}
            onChange={set('quantity')}
            required
            disabled={isEditing}
          />
          <p className="mt-1 text-xs text-slate-500">
            {isEditing ? 'Quantity is managed through Stock In/Out to preserve movement history.' : 'Initial quantity. Future changes should use Stock Management.'}
          </p>
          {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>}
        </div>
        <div>
          <label className="label" htmlFor="reorderLevel">Reorder level *</label>
          <input id="reorderLevel" className="input" type="number" min="0" step="1" value={form.reorderLevel} onChange={set('reorderLevel')} required />
          {errors.reorderLevel && <p className="mt-1 text-xs text-red-600">{errors.reorderLevel}</p>}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">Description</label>
        <textarea id="description" className="input min-h-[90px]" value={form.description} onChange={set('description')} maxLength={1000} placeholder="Optional product notes" />
      </div>
      <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}

function ProductDetails({ product }) {
  if (!product) return null;
  const rows = [
    ['Name', product.name],
    ['SKU', product.sku],
    ['Category', product.category],
    ['Supplier', product.supplierId?.name || '—'],
    ['Unit cost', formatCurrency(product.unitCost)],
    ['Selling price', formatCurrency(product.sellingPrice)],
    ['Quantity', String(product.quantity)],
    ['Reorder level', String(product.reorderLevel)],
    ['Status', product.quantity === 0 ? 'Out of stock' : product.quantity <= product.reorderLevel ? 'Low stock' : 'In stock'],
    ['Created', formatDateTime(product.createdAt)],
    ['Updated', formatDateTime(product.updatedAt)],
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
            <p className="mt-1 text-sm text-slate-900">{value}</p>
          </div>
        ))}
      </div>
      <div className="rounded-lg bg-slate-50 px-4 py-3">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Description</p>
        <p className="mt-1 text-sm text-slate-900 whitespace-pre-wrap">{product.description || '—'}</p>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [stockStatus, setStockStatus] = useState(searchParams.get('stockStatus') || 'all');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'createdAt');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'desc');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadSuppliers = async () => {
    try {
      const res = await supplierService.listSuppliers();
      setSuppliers(res.data || []);
    } catch {
      // non-blocking
    }
  };

  const loadCategories = async () => {
    try {
      const res = await productService.getCategories();
      setCategories(res.data || []);
    } catch {
      // non-blocking
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10, sortBy, sortOrder };
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      if (stockStatus && stockStatus !== 'all') params.stockStatus = stockStatus;
      const res = await productService.listProducts(params);
      setProducts(res.data || []);
      setMeta(res.meta || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      toast.error(err.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
    loadCategories();
  }, []);

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, category, stockStatus, sortBy, sortOrder]);

  // keep URL in sync (lightweight)
  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (category) params.category = category;
    if (stockStatus !== 'all') params.stockStatus = stockStatus;
    if (sortBy !== 'createdAt') params.sortBy = sortBy;
    if (sortOrder !== 'desc') params.sortOrder = sortOrder;
    if (page !== 1) params.page = String(page);
    setSearchParams(params, { replace: true });
  }, [search, category, stockStatus, sortBy, sortOrder, page, setSearchParams]);

  const onSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadProducts();
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name || '',
      sku: product.sku || '',
      category: product.category || '',
      description: product.description || '',
      unitCost: String(product.unitCost ?? ''),
      sellingPrice: String(product.sellingPrice ?? ''),
      quantity: String(product.quantity ?? 0),
      reorderLevel: String(product.reorderLevel ?? 0),
      supplierId: product.supplierId?._id || product.supplierId || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!form.sku.trim()) errs.sku = 'SKU is required.';
    if (!form.category.trim()) errs.category = 'Category is required.';
    if (form.unitCost === '' || Number(form.unitCost) < 0) errs.unitCost = 'Unit cost must be 0 or more.';
    if (form.sellingPrice === '' || Number(form.sellingPrice) < 0) errs.sellingPrice = 'Selling price must be 0 or more.';
    if (form.quantity === '' || !Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 0) errs.quantity = 'Quantity must be a non-negative integer.';
    if (form.reorderLevel === '' || !Number.isInteger(Number(form.reorderLevel)) || Number(form.reorderLevel) < 0) errs.reorderLevel = 'Reorder level must be a non-negative integer.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim().toUpperCase(),
        category: form.category.trim(),
        description: form.description.trim(),
        unitCost: Number(form.unitCost),
        sellingPrice: Number(form.sellingPrice),
        reorderLevel: Number(form.reorderLevel),
        supplierId: form.supplierId || null,
      };

      if (!editing) {
        payload.quantity = Number(form.quantity);
        await productService.createProduct(payload);
        toast.success('Product created successfully.');
      } else {
        // Quantity is managed via stock operations; don't send it on edit.
        await productService.updateProduct(editing._id, payload);
        toast.success('Product updated successfully.');
      }

      setModalOpen(false);
      setEditing(null);
      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      const details = err.details;
      if (Array.isArray(details)) {
        const mapped = {};
        details.forEach((d) => { if (d.field) mapped[d.field] = d.message; });
        setFormErrors((prev) => ({ ...prev, ...mapped }));
      }
      toast.error(err.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      const res = await productService.deleteProduct(deleting._id);
      toast.success(res.message || 'Product removed.');
      setDeleting(null);
      await loadProducts();
    } catch (err) {
      toast.error(err.message || 'Failed to delete product.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const categoryOptions = useMemo(() => {
    const set = new Set([...CATEGORIES, ...categories]);
    return Array.from(set).filter(Boolean).sort();
  }, [categories]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">Manage your product catalog, pricing, and stock thresholds.</p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add product
        </button>
      </div>

      <div className="card p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px_180px_180px_auto]">
          <form onSubmit={onSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search products"
            />
          </form>
          <select className="input" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Filter by category">
            <option value="">All categories</option>
            {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input" value={stockStatus} onChange={(e) => { setStockStatus(e.target.value); setPage(1); }} aria-label="Filter by stock status">
            <option value="all">All statuses</option>
            <option value="in-stock">In stock</option>
            <option value="low">Low stock</option>
            <option value="out-of-stock">Out of stock</option>
          </select>
          <select className="input" value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }} aria-label="Sort by">
            <option value="createdAt">Sort: Date created</option>
            <option value="name">Sort: Name</option>
            <option value="price">Sort: Selling price</option>
            <option value="quantity">Sort: Quantity</option>
            <option value="sku">Sort: SKU</option>
          </select>
          <select className="input" value={sortOrder} onChange={(e) => { setSortOrder(e.target.value); setPage(1); }} aria-label="Sort order">
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => { setSearch(''); setCategory(''); setStockStatus('all'); setSortBy('createdAt'); setSortOrder('desc'); setPage(1); }}
          >
            <X className="h-4 w-4" />
            Clear
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Loading products..." />
        ) : products.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Package}
              title="No products found"
              description={search || category || stockStatus !== 'all' ? 'Try adjusting your search or filters.' : 'Add your first product to start tracking inventory.'}
              action={!search && !category && stockStatus === 'all' ? (
                <button type="button" className="btn-primary" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Add product
                </button>
              ) : null}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Product</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Unit cost</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Price</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Qty</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Supplier</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {products.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">{p.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700">{p.category}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{formatCurrency(p.unitCost)}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{formatCurrency(p.sellingPrice)}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">
                        <span className="font-medium">{p.quantity}</span>
                        <span className="text-slate-400"> / {p.reorderLevel}</span>
                      </td>
                      <td className="px-4 py-3"><StockStatusBadge quantity={p.quantity} reorderLevel={p.reorderLevel} /></td>
                      <td className="px-4 py-3 text-sm text-slate-700">{p.supplierId?.name || <span className="text-slate-400">—</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800" onClick={() => setViewing(p)} aria-label={`View ${p.name}`} title="View">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`} title="Delete / archive">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit product' : 'Add product'}
        description={editing ? 'Update product details. Stock quantity is managed through Stock Management.' : 'Add a new product to your inventory catalog.'}
        onClose={() => { if (!saving) setModalOpen(false); }}
      >
        <ProductForm
          form={form}
          setForm={setForm}
          suppliers={suppliers}
          errors={formErrors}
          onSubmit={handleSave}
          submitting={saving}
          submitLabel={editing ? 'Save changes' : 'Create product'}
          isEditing={!!editing}
        />
      </Modal>

      <Modal open={!!viewing} title="Product details" onClose={() => setViewing(null)} maxWidth="max-w-3xl">
        <ProductDetails product={viewing} />
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Delete product"
        message={deleting ? `Delete "${deleting.name}" (${deleting.sku})? If this product has stock movement history, it will be archived instead to preserve records.` : ''}
        confirmLabel="Delete"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onClose={() => { if (!deleteLoading) setDeleting(null); }}
      />
    </div>
  );
}
