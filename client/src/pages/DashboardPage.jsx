import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Boxes,
  DollarSign,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { getDashboard } from '../services/dashboardService.js';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/format.js';
import Spinner from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Badge, { StockStatusBadge } from '../components/Badge.jsx';

function StatCard({ title, value, subtitle, icon: Icon, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    blue: 'bg-blue-100 text-blue-700',
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone] || tones.slate}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDashboard();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm font-medium text-red-600">{error}</p>
        <button type="button" className="btn-primary mt-4" onClick={load}>Try again</button>
      </div>
    );
  }

  const totals = data?.totals || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">Overview of your inventory health and recent activity.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/stock" className="btn-primary">
            <ArrowLeftRight className="h-4 w-4" />
            Record stock movement
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active products"
          value={formatNumber(totals.totalProducts)}
          subtitle="Products currently tracked"
          icon={Package}
          tone="blue"
        />
        <StatCard
          title="Total units in stock"
          value={formatNumber(totals.totalUnits)}
          subtitle="Across all active products"
          icon={Boxes}
          tone="slate"
        />
        <StatCard
          title="Inventory value"
          value={formatCurrency(totals.totalInventoryValue)}
          subtitle="Based on unit cost"
          icon={DollarSign}
          tone="green"
        />
        <StatCard
          title="Low stock items"
          value={formatNumber(totals.lowStockCount)}
          subtitle="At or below reorder level"
          icon={AlertTriangle}
          tone="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Stock by category</h2>
              <p className="text-sm text-slate-500">Current units available per category.</p>
            </div>
          </div>
          {data.stockByCategory?.length ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.stockByCategory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value, name) => [formatNumber(value), name === 'totalUnits' ? 'Units' : name]}
                    contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0' }}
                  />
                  <Bar dataKey="totalUnits" name="Units" fill="#1e3a66" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              No category data yet. Add products to see stock distribution.
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Stock movement trends</h2>
            <p className="text-sm text-slate-500">Units moved in and out over the last 14 days.</p>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.movementTrends || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0' }} />
                <Legend />
                <Line type="monotone" dataKey="inQty" name="Stock in" stroke="#059669" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="outQty" name="Stock out" stroke="#dc2626" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom panels */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent stock movements</h2>
              <p className="text-sm text-slate-500">Latest inventory changes.</p>
            </div>
            <Link to="/movements" className="text-sm font-medium text-brand-700 hover:text-brand-600">View all</Link>
          </div>
          {data.recentMovements?.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentMovements.map((m) => (
                <div key={m._id} className="flex items-center gap-4 px-5 py-4">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${m.type === 'IN' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {m.type === 'IN' ? <ArrowDownToLine className="h-4 w-4" /> : <ArrowUpFromLine className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {m.productId?.name || 'Unknown product'}
                      <span className="ml-2 text-slate-400">{m.productId?.sku ? `(${m.productId.sku})` : ''}</span>
                    </p>
                    <p className="truncate text-sm text-slate-500">{m.reason} • {formatDateTime(m.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${m.type === 'IN' ? 'text-emerald-700' : 'text-red-700'}`}>
                      {m.type === 'IN' ? '+' : '-'}{m.quantity}
                    </p>
                    <p className="text-xs text-slate-500">Qty now: {m.newQuantity}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">No stock movements recorded yet.</div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Products needing restock</h2>
              <p className="text-sm text-slate-500">Items at or below reorder level.</p>
            </div>
            <Link to="/low-stock" className="text-sm font-medium text-brand-700 hover:text-brand-600">View all</Link>
          </div>
          {data.restockProducts?.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Product</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Stock</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.restockProducts.map((p) => (
                    <tr key={p._id}>
                      <td className="px-5 py-3">
                        <p className="text-sm font-medium text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">{p.sku}</p>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-700">
                        {p.quantity} / <span className="text-slate-500">{p.reorderLevel} min</span>
                      </td>
                      <td className="px-5 py-3">
                        <StockStatusBadge quantity={p.quantity} reorderLevel={p.reorderLevel} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={`/stock?productId=${p._id}&type=IN`}
                          className="text-sm font-medium text-brand-700 hover:text-brand-600"
                        >
                          Stock in
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                icon={TrendingUp}
                title="All stocked up"
                description="No products are currently at or below their reorder level."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
