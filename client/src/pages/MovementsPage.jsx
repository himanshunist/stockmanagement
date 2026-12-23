import { useEffect, useState } from 'react';
import { History, FilterX } from 'lucide-react';
import { useToast } from '../components/Toast.jsx';
import Spinner from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import Badge from '../components/Badge.jsx';
import * as stockService from '../services/stockService.js';
import * as productService from '../services/productService.js';
import { formatDateTime } from '../utils/format.js';

export default function MovementsPage() {
  const toast = useToast();
  const [movements, setMovements] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);

  const [productId, setProductId] = useState('');
  const [type, setType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const loadProducts = async () => {
    try {
      const res = await productService.listProducts({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' });
      setProducts(res.data || []);
    } catch {
      // non-blocking
    }
  };

  const loadMovements = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (productId) params.productId = productId;
      if (type) params.type = type;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await stockService.listMovements(params);
      setMovements(res.data || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0, limit: 20 });
    } catch (err) {
      toast.error(err.message || 'Failed to load movement history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadMovements(); }, [page, productId, type, startDate, endDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const clearFilters = () => {
    setProductId('');
    setType('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasFilters = productId || type || startDate || endDate;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">Review every stock change. Movement records are preserved for audit and tracking.</p>
      </div>

      <div className="card p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="label" htmlFor="filter-product">Product</label>
            <select id="filter-product" className="input" value={productId} onChange={(e) => { setProductId(e.target.value); setPage(1); }}>
              <option value="">All products</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="filter-type">Movement type</label>
            <select id="filter-type" className="input" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="">All types</option>
              <option value="IN">Stock In</option>
              <option value="OUT">Stock Out</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="filter-start">From date</label>
            <input id="filter-start" type="date" className="input" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} />
          </div>
          <div>
            <label className="label" htmlFor="filter-end">To date</label>
            <input id="filter-end" type="date" className="input" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} />
          </div>
          <div className="flex items-end">
            <button type="button" className="btn-secondary w-full" onClick={clearFilters} disabled={!hasFilters}>
              <FilterX className="h-4 w-4" />
              Clear filters
            </button>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Loading movements..." />
        ) : movements.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={History}
              title="No movement records found"
              description={hasFilters ? 'Try adjusting or clearing your filters.' : 'Stock movements will appear here after you record stock in or stock out operations.'}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Date & time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Product</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Qty changed</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Previous</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Resulting</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Reason</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {movements.map((m) => (
                    <tr key={m._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-sm text-slate-700 whitespace-nowrap">{formatDateTime(m.createdAt)}</td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-slate-900">{m.productId?.name || 'Unknown product'}</p>
                        <p className="text-xs text-slate-500">{m.productId?.sku || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={m.type === 'IN' ? 'green' : 'red'}>
                          {m.type === 'IN' ? 'Stock In' : 'Stock Out'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold">
                        <span className={m.type === 'IN' ? 'text-emerald-700' : 'text-red-700'}>
                          {m.type === 'IN' ? '+' : '-'}{m.quantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700">{m.previousQuantity}</td>
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">{m.newQuantity}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{m.reason}</td>
                      <td className="px-4 py-3 text-sm text-slate-500">{m.reference || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
