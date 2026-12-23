import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, Package, AlertCircle } from 'lucide-react';
import { useToast } from '../components/Toast.jsx';
import Spinner from '../components/Spinner.jsx';
import * as productService from '../services/productService.js';
import * as stockService from '../services/stockService.js';
import { STOCK_REASONS_IN, STOCK_REASONS_OUT } from '../utils/constants.js';
import { formatNumber } from '../utils/format.js';

function StockForm({ type, products, preselectedProductId, onSuccess }) {
  const toast = useToast();
  const isIn = type === 'IN';
  const reasons = isIn ? STOCK_REASONS_IN : STOCK_REASONS_OUT;

  const [productId, setProductId] = useState(preselectedProductId || '');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState(reasons[0]);
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preselectedProductId) setProductId(preselectedProductId);
  }, [preselectedProductId]);

  useEffect(() => {
    setReason(reasons[0]);
  }, [type]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedProduct = useMemo(() => products.find((p) => p._id === productId), [products, productId]);
  const qtyNum = Number(quantity);
  const exceedsStock = !isIn && selectedProduct && Number.isInteger(qtyNum) && qtyNum > 0 && qtyNum > selectedProduct.quantity;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!productId) { setError('Please select a product.'); return; }
    if (!Number.isInteger(qtyNum) || qtyNum <= 0) { setError('Quantity must be a positive integer.'); return; }
    if (!reason.trim()) { setError('Reason is required.'); return; }
    if (exceedsStock) { setError(`Insufficient stock. Available: ${selectedProduct.quantity}.`); return; }

    setSubmitting(true);
    try {
      const requestId = `${type}-${productId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const payload = {
        productId,
        quantity: qtyNum,
        reason,
        reference: reference.trim(),
        notes: notes.trim(),
        requestId,
      };
      const res = isIn ? await stockService.stockIn(payload) : await stockService.stockOut(payload);
      toast.success(res.message || (isIn ? 'Stock added.' : 'Stock removed.'));
      setQuantity('');
      setReference('');
      setNotes('');
      onSuccess?.(res.data);
    } catch (err) {
      setError(err.message || 'Stock operation failed.');
      toast.error(err.message || 'Stock operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="label" htmlFor={`${type}-product`}>Product *</label>
        <select
          id={`${type}-product`}
          className="input"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          required
        >
          <option value="">Select a product...</option>
          {products.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name} ({p.sku}) — Qty: {p.quantity}
            </option>
          ))}
        </select>
      </div>

      {selectedProduct && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-slate-600">
            <span><span className="font-medium text-slate-800">Current stock:</span> {formatNumber(selectedProduct.quantity)}</span>
            <span><span className="font-medium text-slate-800">Reorder level:</span> {formatNumber(selectedProduct.reorderLevel)}</span>
            <span><span className="font-medium text-slate-800">Category:</span> {selectedProduct.category}</span>
          </div>
          {!isIn && selectedProduct.quantity === 0 && (
            <p className="mt-2 text-amber-700">This product is out of stock.</p>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`${type}-quantity`}>Quantity *</label>
          <input
            id={`${type}-quantity`}
            className="input"
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Enter positive quantity"
            required
          />
          {exceedsStock && (
            <p className="mt-1 text-xs text-red-600">Cannot exceed available stock ({selectedProduct.quantity}).</p>
          )}
        </div>
        <div>
          <label className="label" htmlFor={`${type}-reason`}>Reason *</label>
          <select id={`${type}-reason`} className="input" value={reason} onChange={(e) => setReason(e.target.value)} required>
            {reasons.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`${type}-reference`}>Reference (optional)</label>
          <input id={`${type}-reference`} className="input" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} placeholder="e.g. PO-1024 / Invoice #" />
        </div>
        <div>
          <label className="label" htmlFor={`${type}-notes`}>Notes (optional)</label>
          <input id={`${type}-notes`} className="input" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="Any additional details" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-4">
        <p className="text-xs text-slate-500">
          {isIn ? 'Stock will be added and a movement record will be created.' : 'Stock will be removed only if enough quantity is available.'}
        </p>
        <button
          type="submit"
          className={isIn ? 'btn-primary' : 'btn-danger'}
          disabled={submitting || exceedsStock}
        >
          {submitting ? 'Processing...' : isIn ? 'Add stock' : 'Remove stock'}
        </button>
      </div>
    </form>
  );
}

export default function StockPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(searchParams.get('type') === 'OUT' ? 'OUT' : 'IN');
  const [lastResult, setLastResult] = useState(null);

  const preselectedProductId = searchParams.get('productId') || '';

  const loadProducts = async () => {
    setLoading(true);
    try {
      // Load a large page of active products for selection.
      const res = await productService.listProducts({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' });
      setProducts(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = searchParams.get('type');
    if (t === 'IN' || t === 'OUT') setActiveTab(t);
  }, [searchParams]);

  const handleSuccess = async (result) => {
    setLastResult(result);
    // Refresh products so quantities are current.
    await loadProducts();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">Record stock purchases, returns, sales, or adjustments. Every operation creates a movement record.</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="card overflow-hidden">
          <div className="border-b border-slate-200 px-5 pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('IN')}
                className={`inline-flex items-center gap-2 rounded-t-lg border-b-2 px-4 py-3 text-sm font-medium ${activeTab === 'IN' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <ArrowDownToLine className="h-4 w-4" />
                Stock In
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('OUT')}
                className={`inline-flex items-center gap-2 rounded-t-lg border-b-2 px-4 py-3 text-sm font-medium ${activeTab === 'OUT' ? 'border-red-600 text-red-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <ArrowUpFromLine className="h-4 w-4" />
                Stock Out
              </button>
            </div>
          </div>
          <div className="p-5">
            {loading ? (
              <Spinner label="Loading products..." />
            ) : products.length === 0 ? (
              <div className="py-8 text-center">
                <Package className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-slate-900">No products available</p>
                <p className="mt-1 text-sm text-slate-500">Create a product before recording stock movements.</p>
                <Link to="/products" className="btn-primary mt-4 inline-flex">Go to Products</Link>
              </div>
            ) : (
              <StockForm
                type={activeTab}
                products={products}
                preselectedProductId={preselectedProductId}
                onSuccess={handleSuccess}
              />
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="text-base font-semibold text-slate-900">Last operation</h2>
            <p className="mt-1 text-sm text-slate-500">The most recent stock update in this session.</p>
            {lastResult ? (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="font-medium text-slate-900">{lastResult.product?.name}</p>
                  <p className="text-slate-500">{lastResult.product?.sku}</p>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Type</span>
                  <span className={lastResult.movement?.type === 'IN' ? 'font-medium text-emerald-700' : 'font-medium text-red-700'}>
                    {lastResult.movement?.type === 'IN' ? 'Stock In' : 'Stock Out'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Quantity changed</span>
                  <span className="font-medium text-slate-900">{lastResult.movement?.quantity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Previous quantity</span>
                  <span className="text-slate-900">{lastResult.movement?.previousQuantity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">New quantity</span>
                  <span className="font-semibold text-slate-900">{lastResult.movement?.newQuantity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reason</span>
                  <span className="text-slate-900">{lastResult.movement?.reason}</span>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                No stock operation recorded yet.
              </div>
            )}
          </div>

          <div className="card p-5">
            <h2 className="text-base font-semibold text-slate-900">Tips</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>• Use <span className="font-medium">Stock In</span> for purchases, returns, or restocking.</li>
              <li>• Use <span className="font-medium">Stock Out</span> for sales, damage, or internal use.</li>
              <li>• Stock-out is blocked when quantity exceeds available stock.</li>
              <li>• Every successful operation creates a movement history record.</li>
            </ul>
            <Link to="/movements" className="mt-4 inline-flex text-sm font-medium text-brand-700 hover:text-brand-600">
              View movement history →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
