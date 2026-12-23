import { useState } from 'react';
import { Save, Info } from 'lucide-react';
import { useToast } from '../components/Toast.jsx';

const STORAGE_KEY = 'stockpilot_settings';

const loadSettings = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { businessName: 'My Business', defaultLowStockThresholdHint: true, currency: 'USD' };
    return { businessName: 'My Business', defaultLowStockThresholdHint: true, currency: 'USD', ...JSON.parse(raw) };
  } catch {
    return { businessName: 'My Business', defaultLowStockThresholdHint: true, currency: 'USD' };
  }
};

export default function SettingsPage() {
  const toast = useToast();
  const [settings, setSettings] = useState(loadSettings);
  const [saving, setSaving] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      toast.success('Settings saved locally.');
    } catch {
      toast.error('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">Basic application preferences for this browser.</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <form onSubmit={handleSave} className="card p-6">
          <h2 className="text-base font-semibold text-slate-900">Preferences</h2>
          <p className="mt-1 text-sm text-slate-500">These settings are stored locally in your browser for this demo.</p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="businessName">Business name</label>
              <input
                id="businessName"
                className="input max-w-md"
                value={settings.businessName}
                onChange={(e) => setSettings((s) => ({ ...s, businessName: e.target.value }))}
                maxLength={80}
                placeholder="Your business name"
              />
            </div>

            <div>
              <label className="label" htmlFor="currency">Display currency</label>
              <select
                id="currency"
                className="input max-w-md"
                value={settings.currency}
                onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value }))}
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
              </select>
              <p className="mt-1 text-xs text-slate-500">Dashboard currency formatting currently defaults to USD in this version.</p>
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-brand-500"
                checked={settings.defaultLowStockThresholdHint}
                onChange={(e) => setSettings((s) => ({ ...s, defaultLowStockThresholdHint: e.target.checked }))}
              />
              <div>
                <p className="text-sm font-medium text-slate-900">Show low-stock guidance</p>
                <p className="text-sm text-slate-500">Display reorder reminders and low-stock tips in the interface.</p>
              </div>
            </label>
          </div>

          <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save settings'}
            </button>
          </div>
        </form>

        <div className="card p-6">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">About StockPilot</h2>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Application</dt>
              <dd className="font-medium text-slate-900">StockPilot</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Version</dt>
              <dd className="font-medium text-slate-900">1.0.0</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Stack</dt>
              <dd className="font-medium text-slate-900">MERN</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">API</dt>
              <dd className="font-medium text-slate-900">{import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-slate-500">
            Inventory quantities are stored in MongoDB and updated through validated server endpoints to keep stock history consistent.
          </p>
        </div>
      </div>
    </div>
  );
}
