import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, CreditCard, Search } from 'lucide-react';
import { paymentMethodsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function PaymentMethodsPage() {
  const { showToast } = useToast();
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPm, setEditingPm] = useState(null);
  const [methodName, setMethodName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMethods = useCallback(async () => {
    setLoading(true);
    try {
      const params = search.trim() ? { search: search.trim() } : {};
      const res = await paymentMethodsAPI.getAll(params);
      setMethods(res.data.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load payment methods.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    loadMethods();
  }, [loadMethods]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!methodName.trim()) {
      showToast('Payment method name is required.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (editingPm) {
        await paymentMethodsAPI.update(editingPm.payment_method_id, {
          method_name: methodName.trim(),
        });
        showToast('Payment method updated successfully.');
      } else {
        await paymentMethodsAPI.create({ method_name: methodName.trim() });
        showToast('Payment method added successfully.');
      }
      setModalOpen(false);
      loadMethods();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save payment method.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await paymentMethodsAPI.remove(deleteTarget.payment_method_id);
      showToast('Payment method deleted successfully.');
      setDeleteTarget(null);
      loadMethods();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot delete payment method.', 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Payment Methods</h2>
          <p className="text-sm text-slate-500">
            Manage your cash, bank accounts, cards, and digital wallets.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingPm(null);
            setMethodName('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Payment Method</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search payment methods..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : methods.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payment methods found"
          description="Add payment methods like Cash, Bank Transfer, or Debit Card."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {methods.map((pm) => {
            const inUse = Number(pm.transaction_count) > 0;
            return (
              <div
                key={pm.payment_method_id}
                className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center justify-between gap-3 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 truncate">
                      {pm.method_name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {pm.transaction_count} transactions
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      setEditingPm(pm);
                      setMethodName(pm.method_name);
                      setModalOpen(true);
                    }}
                    className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(pm)}
                    disabled={inUse}
                    className={`p-2 rounded-lg transition ${
                      inUse
                        ? 'text-slate-300 cursor-not-allowed'
                        : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                    }`}
                    title={
                      inUse
                        ? 'Cannot delete: used by existing transactions'
                        : 'Delete'
                    }
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPm ? 'Edit Payment Method' : 'Add Payment Method'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Method Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={50}
              value={methodName}
              onChange={(e) => setMethodName(e.target.value)}
              placeholder="e.g., Cash, Debit Card, Mobile Payment"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingPm ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Payment Method"
        message={`Are you sure you want to delete "${deleteTarget?.method_name}"?`}
      />
    </div>
  );
}
