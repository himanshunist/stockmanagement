import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  History,
  Truck,
  AlertTriangle,
  Settings,
  Menu,
  X,
  Boxes,
  ChevronLeft,
  Bell,
} from 'lucide-react';
import { cn } from '../utils/format.js';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/stock', label: 'Stock Management', icon: ArrowLeftRight },
  { to: '/movements', label: 'Movement History', icon: History },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/low-stock', label: 'Low Stock Alerts', icon: AlertTriangle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const pageTitles = {
  '/': 'Dashboard',
  '/products': 'Products',
  '/stock': 'Stock Management',
  '/movements': 'Movement History',
  '/suppliers': 'Suppliers',
  '/low-stock': 'Low Stock Alerts',
  '/settings': 'Settings',
};

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const title = pageTitles[location.pathname] || 'StockPilot';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-navy-800 bg-navy-950 text-slate-100 transition-all duration-200',
          collapsed ? 'w-20' : 'w-72',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-navy-800 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Boxes className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold tracking-tight text-white">StockPilot</p>
                <p className="truncate text-xs text-slate-400">Inventory control</p>
              </div>
            )}
          </div>
          <button
            type="button"
            className="hidden rounded-lg p-2 text-slate-400 hover:bg-navy-800 hover:text-white lg:inline-flex"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronLeft className={cn('h-5 w-5 transition-transform', collapsed && 'rotate-180')} />
          </button>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {!collapsed && <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Workspace</p>}
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-white/10 text-white'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  )
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-navy-800 p-4">
          <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-700 text-sm font-semibold text-white">
              SP
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">Store Admin</p>
                <p className="truncate text-xs text-slate-400">admin@stockpilot.local</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className={cn('min-h-screen transition-all duration-200', collapsed ? 'lg:pl-20' : 'lg:pl-72')}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
              <p className="hidden text-xs text-slate-500 sm:block">Manage inventory with confidence</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NavLink
              to="/low-stock"
              className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              aria-label="View low stock alerts"
              title="Low stock alerts"
            >
              <Bell className="h-5 w-5" />
            </NavLink>
            <div className="hidden items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-white">
                SA
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-slate-800">Store Admin</p>
                <p className="text-xs text-slate-500">Inventory Manager</p>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
