import { cn } from '../utils/format.js';

const variants = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/20',
};

export default function Badge({ children, variant = 'slate', className = '' }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset', variants[variant], className)}>
      {children}
    </span>
  );
}

export function StockStatusBadge({ quantity, reorderLevel }) {
  if (quantity === 0) return <Badge variant="red">Out of stock</Badge>;
  if (quantity <= reorderLevel) return <Badge variant="amber">Low stock</Badge>;
  return <Badge variant="green">In stock</Badge>;
}
