import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDownToLine, PackageCheck } from 'lucide-react';
import Spinner from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { StockStatusBadge } from '../components/Badge.jsx';
import { useToast } from '../components/Toast.jsx';
import * as productService from '../services/productService.js';
import { formatNumber } from '../utils/format.js';

export default function LowStockPage() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await productService.listProducts({
        page: 1,
        limit: 100,
        stockStatus: 'low',
        sortBy: 'quantity',
        sortOrder: 'asc',
      });
      setProducts(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load low stock products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const outOfStockCount = products.filter((p) => p.quantity === 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">Products at or below their reorder level need attention.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={load}>Refresh</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Low / out of stock</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNumber(products.length)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Out of stock</p>
          <p className="mt-2 text-2xl font-semibold text-red-700">{formatNumber(outOfStockCount)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Low but available</p>
          <p className="mt-2 text-2xl font-semibold text-amber-700">{formatNumber(products.length - outOfStockCount)}</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Loading low stock alerts..." />
        ) : products.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={PackageCheck}
              title="No low stock alerts"
              description="All active products are above their reorder levels."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Product</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Current qty</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Reorder level</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Gap</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {products.map((p) => {
                  const gap = Math.max(0, p.reorderLevel - p.quantity);
                  return (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-9 w-9 items-center justify-center rounded-full ${p.quantity === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                            <AlertTriangle className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">{p.name}</p>
                            <p className="text-xs text-slate-500">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700">{p.category}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-900">{p.quantity}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{p.reorderLevel}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">
                        {gap > 0 ? <span className="text-amber-700">Need +{gap}</span> : <span className="text-slate-400">At limit</span>}
                      </td>
                      <td className="px-4 py-3"><StockStatusBadge quantity={p.quantity} reorderLevel={p.reorderLevel} /></td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/stock?productId=${p._id}&type=IN`} className="btn-secondary inline-flex px-3 py-2">
                          <ArrowDownToLine className="h-4 w-4" />
                          Stock in
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
