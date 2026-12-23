import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Truck, Mail, Phone, MapPin, User } from 'lucide-react';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Spinner from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useToast } from '../components/Toast.jsx';
import * as supplierService from '../services/supplierService.js';

const emptyForm = { name: '', contactPerson: '', email: '', phone: '', address: '' };

function SupplierForm({ form, setForm, errors, onSubmit, submitting, submitLabel }) {
  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="supplier-name">Supplier name *</label>
          <input id="supplier-name" className="input" value={form.name} onChange={set('name')} required maxLength={120} />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
        </div>
        <div>
          <label className="label" htmlFor="contactPerson">Contact person *</label>
          <input id="contactPerson" className="input" value={form.contactPerson} onChange={set('contactPerson')} required maxLength={120} />
          {errors.contactPerson && <p className="mt-1 text-xs text-red-600">{errors.contactPerson}</p>}
        </div>
        <div>
          <label className="label" htmlFor="email">Email *</label>
          <input id="email" type="email" className="input" value={form.email} onChange={set('email')} required maxLength={120} placeholder="name@company.com" />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone *</label>
          <input id="phone" className="input" value={form.phone} onChange={set('phone')} required maxLength={30} placeholder="+1 555 0100" />
          {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="address">Address *</label>
        <textarea id="address" className="input min-h-[80px]" value={form.address} onChange={set('address')} required maxLength={300} />
        {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
      </div>
      <div className="flex justify-end border-t border-slate-200 pt-4">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default function SuppliersPage() {
  const toast = useToast();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await supplierService.listSuppliers();
      setSuppliers(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load suppliers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const openCreate = () => { setEditing(null); setForm(emptyForm); setErrors({}); setModalOpen(true); };
  const openEdit = (s) => {
    setEditing(s);
    setForm({
      name: s.name || '',
      contactPerson: s.contactPerson || '',
      email: s.email || '',
      phone: s.phone || '',
      address: s.address || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required.';
    if (!form.contactPerson.trim()) e.contactPerson = 'Contact person is required.';
    if (!form.email.trim()) e.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email.';
    if (!form.phone.trim()) e.phone = 'Phone is required.';
    if (!form.address.trim()) e.address = 'Address is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        contactPerson: form.contactPerson.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      };
      if (editing) {
        await supplierService.updateSupplier(editing._id, payload);
        toast.success('Supplier updated.');
      } else {
        await supplierService.createSupplier(payload);
        toast.success('Supplier created.');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      const details = err.details;
      if (Array.isArray(details)) {
        const mapped = {};
        details.forEach((d) => { if (d.field) mapped[d.field] = d.message; });
        setErrors((prev) => ({ ...prev, ...mapped }));
      }
      toast.error(err.message || 'Failed to save supplier.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await supplierService.deleteSupplier(deleting._id);
      toast.success('Supplier deleted.');
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete supplier.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">Manage supplier contacts and link them to products.</p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add supplier
        </button>
      </div>

      {loading ? (
        <div className="card"><Spinner label="Loading suppliers..." /></div>
      ) : suppliers.length === 0 ? (
        <div className="card p-6">
          <EmptyState
            icon={Truck}
            title="No suppliers yet"
            description="Add suppliers to track where products come from and who to contact for restocking."
            action={<button type="button" className="btn-primary" onClick={openCreate}><Plus className="h-4 w-4" />Add supplier</button>}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {suppliers.map((s) => (
            <div key={s._id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-slate-900">{s.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">Supplier</p>
                </div>
                <div className="flex gap-1">
                  <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700" onClick={() => openEdit(s)} aria-label={`Edit ${s.name}`}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700" onClick={() => setDeleting(s)} aria-label={`Delete ${s.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <div className="flex items-start gap-3"><User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span>{s.contactPerson}</span></div>
                <div className="flex items-start gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><a className="break-all hover:text-brand-700" href={`mailto:${s.email}`}>{s.email}</a></div>
                <div className="flex items-start gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span>{s.phone}</span></div>
                <div className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span className="whitespace-pre-wrap">{s.address}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit supplier' : 'Add supplier'}
        description={editing ? 'Update supplier contact details.' : 'Add a supplier so you can associate products and plan restocking.'}
        onClose={() => { if (!saving) setModalOpen(false); }}
      >
        <SupplierForm form={form} setForm={setForm} errors={errors} onSubmit={handleSave} submitting={saving} submitLabel={editing ? 'Save changes' : 'Create supplier'} />
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Delete supplier"
        message={deleting ? `Delete "${deleting.name}"? Suppliers linked to products cannot be deleted.` : ''}
        confirmLabel="Delete"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onClose={() => { if (!deleteLoading) setDeleting(null); }}
      />
    </div>
  );
}
